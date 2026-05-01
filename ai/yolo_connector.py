import cv2
import time
import socketio
import threading
import os
import math
from collections import defaultdict
from flask import Flask, Response, request, jsonify
from flask_cors import CORS
import torch
import numpy as np

# Bypass torch strict load to avoid YOLO model crashes
_original_load = torch.load
def _patched_load(*args, **kwargs):
    kwargs['weights_only'] = False
    return _original_load(*args, **kwargs)
torch.load = _patched_load

from ultralytics import YOLO

# ==========================================
# 1. INITIALIZATION & FLASK
# ==========================================
app = Flask(__name__)
CORS(app) 

UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

sio = socketio.Client()
backend_url = 'http://localhost:3001'

try:
    print("[SYS] Loading YOLO11n (Maximum Speed Variant)")
    model = YOLO('yolo11n.pt')
except Exception as e:
    model = YOLO('yolov8n.pt')

global_frame = None
latest_count = 0
lock = threading.Lock()
current_video_source = 0 
source_changed = False   

track_history = defaultdict(lambda: [])
last_centroids = {}  # Store previous coordinates to compute physics vectors
average_velocity = 0
stampede_active = False
occupancy_buffer = []

# ==========================================
# 2. SOCKET.IO EVENTS
# ==========================================
@sio.event
def connect(): print("[NET] Connected to Master Node")

@sio.event
def disconnect(): print("[NET] Disconnected from Master Node")

# ==========================================
# 3. KINEMATICS ENGINE & FRAME CACHING
# ==========================================
def calculate_distance(p1, p2):
    return math.sqrt((p1[0] - p2[0])**2 + (p1[1] - p2[1])**2)

def ai_vision_loop(zone_id='camera_1'):
    global global_frame, latest_count, current_video_source, source_changed, track_history, occupancy_buffer
    global last_centroids, average_velocity, stampede_active
    
    while not sio.connected:
        try: sio.connect(backend_url)
        except: time.sleep(2)

    last_emit_time = 0
    cap = None
    frame_count = 0
    SKIP_FRAMES = 2 # Solves CPU lag. We only analyze 1 out of 3 frames.
    
    cached_boxes = []
    cached_colors = []

    while True:
        if cap is None or source_changed:
            if cap is not None: cap.release()
            cap = cv2.VideoCapture(current_video_source)
            if not cap.isOpened(): cap = cv2.VideoCapture(0)
            source_changed = False
            track_history.clear()
            last_centroids.clear()
            occupancy_buffer.clear()
            frame_count = 0

        success, frame = cap.read()
        if not success:
            cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
            continue

        frame = cv2.resize(frame, (800, 600))
        annotated_frame = frame.copy()
        
        # Sector Grid Analysis Overlay
        height, width, _ = annotated_frame.shape
        cv2.line(annotated_frame, (width//2, 0), (width//2, height), (255,255,255), 1)
        cv2.line(annotated_frame, (0, height//2), (width, height//2), (255,255,255), 1)
        
        cv2.putText(annotated_frame, "SECTOR ALPHA", (20, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255,255,255), 1)

        raw_person_count = 0
        frame_count += 1

        # KINEMATICS ENGINE (Operates every N frames for max performance)
        if frame_count % (SKIP_FRAMES + 1) == 0:
            results = model.track(frame, classes=[0], persist=True, verbose=False, conf=0.03, iou=0.45)
            
            cached_boxes = []
            cached_colors = []
            current_frame_velocities = []

            if len(results) > 0 and results[0].boxes is not None:
                result = results[0]
                has_tracking = result.boxes.id is not None
                boxes_xyxy = result.boxes.xyxy.cpu().numpy()
                track_ids = result.boxes.id.int().cpu().tolist() if has_tracking else []
                raw_person_count = len(boxes_xyxy)
                
                centroids = []
                for box in boxes_xyxy:
                    centroids.append(((box[0] + box[2]) / 2, (box[1] + box[3]) / 2))

                for i, box in enumerate(boxes_xyxy):
                    x1, y1, x2, y2 = map(int, box)
                    my_centroid = centroids[i]
                    
                    # Proximity Crush Check
                    nearby_count = sum(1 for j, other in enumerate(centroids) if i != j and calculate_distance(my_centroid, other) < 45)
                    is_danger = nearby_count >= 3
                    box_color = (0, 0, 255) if is_danger else (255, 120, 0) # BGR natively
                    
                    cached_boxes.append((x1, y1, x2, y2))
                    cached_colors.append(box_color)

                    # Velocity Tracking (Stampede Logic)
                    if has_tracking and i < len(track_ids):
                        t_id = track_ids[i]
                        if t_id in last_centroids:
                            dist_moved = calculate_distance(my_centroid, last_centroids[t_id])
                            current_frame_velocities.append(dist_moved)
                        last_centroids[t_id] = my_centroid

                # Compute Crowd Physics
                if len(current_frame_velocities) > 0:
                    average_velocity = sum(current_frame_velocities) / len(current_frame_velocities)
                else:
                    average_velocity = 0
                    
                # Threshold for sudden sprint (stampede flight)
                stampede_active = average_velocity > 12.5 

            # Mathematical Smoothing Buffer
            occupancy_buffer.append(raw_person_count)
            if len(occupancy_buffer) > 6: occupancy_buffer.pop(0)
            smoothed_count = int(np.mean(occupancy_buffer)) if occupancy_buffer else 0
            latest_count = smoothed_count

        # Instantaneous Cached Render (Solves 30-sec Lag Issue)
        for idx, (bx) in enumerate(cached_boxes):
            b_color = cached_colors[idx]
            cv2.rectangle(annotated_frame, (bx[0], bx[1]), (bx[2], bx[3]), b_color, 2 if b_color == (0,0,255) else 1)
            
        if stampede_active:
            cv2.putText(annotated_frame, "!! CRITICAL STAMPEDE FLIGHT !!", (width//2 - 150, 60), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (0,0,255), 2)

        with lock:
            global_frame = annotated_frame.copy()

        # Telemetry Pulse
        current_time = time.time()
        if current_time - last_emit_time >= 0.3:
            sio.emit('ai_update', {
                'zone_id': zone_id, 
                'count': latest_count,
                'velocity': round(average_velocity, 2),
                'stampede': stampede_active
            })
            last_emit_time = current_time

# ==========================================
# 4. FLASK API
# ==========================================
def generate_mjpeg():
    global global_frame
    while True:
        with lock:
            if global_frame is None:
                time.sleep(0.05)
                continue
            ret, buffer = cv2.imencode('.jpg', global_frame, [int(cv2.IMWRITE_JPEG_QUALITY), 65])
            frame_bytes = buffer.tobytes()
        yield (b'--frame\r\n' b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
        time.sleep(0.01)

@app.route('/video_feed')
def video_feed(): return Response(generate_mjpeg(), mimetype='multipart/x-mixed-replace; boundary=frame')

@app.route('/upload', methods=['POST'])
def upload_video():
    global current_video_source, source_changed
    if 'video' not in request.files: return jsonify({"error": "No file"}), 400
    file = request.files['video']
    file.save(os.path.join(UPLOAD_FOLDER, 'custom_feed.mp4'))
    current_video_source = os.path.join(UPLOAD_FOLDER, 'custom_feed.mp4')
    source_changed = True
    return jsonify({"message": "Feed swapped"}), 200

if __name__ == '__main__':
    threading.Thread(target=ai_vision_loop, daemon=True).start()
    app.run(host='0.0.0.0', port=5000, debug=False, use_reloader=False)
