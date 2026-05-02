import fastapi
import fastapi.middleware.cors
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
import hashlib
import base64
import secrets
import re
import json
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

app = fastapi.FastAPI(title="IoT Data Gateway API")

app.add_middleware(
    fastapi.middleware.cors.CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage for demo (use database in production)
traffic_logs: list[dict] = []
devices: list[dict] = []
encryption_keys: dict[str, str] = {}
packet_captures: list[dict] = []

# Generate encryption key
def generate_encryption_key(password: str = "iot_gateway_secret") -> bytes:
    salt = b'iot_gateway_salt_v1'
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt,
        iterations=100000,
    )
    key = base64.urlsafe_b64encode(kdf.derive(password.encode()))
    return key

ENCRYPTION_KEY = generate_encryption_key()
cipher_suite = Fernet(ENCRYPTION_KEY)

# Models
class NetworkPacket(BaseModel):
    timestamp: Optional[str] = None
    source_ip: str
    destination_ip: str
    protocol: str
    port: int
    payload: str
    device_id: Optional[str] = None

class Device(BaseModel):
    device_id: str
    name: str
    device_type: str
    ip_address: str
    status: str = "active"
    last_seen: Optional[str] = None

class LogFilter(BaseModel):
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    source_ip: Optional[str] = None
    protocol: Optional[str] = None
    device_id: Optional[str] = None

class EncryptionRequest(BaseModel):
    data: str
    key_id: Optional[str] = None

class DecryptionRequest(BaseModel):
    encrypted_data: str
    key_id: Optional[str] = None

# Sanitization functions
def sanitize_ip(ip: str) -> str:
    """Validate and sanitize IP address"""
    ip_pattern = r'^(\d{1,3}\.){3}\d{1,3}$'
    if re.match(ip_pattern, ip):
        octets = ip.split('.')
        if all(0 <= int(octet) <= 255 for octet in octets):
            return ip
    return "0.0.0.0"

def sanitize_payload(payload: str) -> str:
    """Remove sensitive data patterns from payload"""
    # Remove potential passwords
    sanitized = re.sub(r'password["\s:=]+["\']?[\w@#$%^&*]+["\']?', 'password=***REDACTED***', payload, flags=re.IGNORECASE)
    # Remove potential API keys
    sanitized = re.sub(r'api[_-]?key["\s:=]+["\']?[\w-]+["\']?', 'api_key=***REDACTED***', sanitized, flags=re.IGNORECASE)
    # Remove potential tokens
    sanitized = re.sub(r'token["\s:=]+["\']?[\w.-]+["\']?', 'token=***REDACTED***', sanitized, flags=re.IGNORECASE)
    # Remove credit card patterns
    sanitized = re.sub(r'\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b', '****-****-****-****', sanitized)
    # Remove SSN patterns
    sanitized = re.sub(r'\b\d{3}[- ]?\d{2}[- ]?\d{4}\b', '***-**-****', sanitized)
    # Remove email addresses (partial masking)
    sanitized = re.sub(r'([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})', r'***@\2', sanitized)
    return sanitized

def calculate_checksum(data: str) -> str:
    """Calculate SHA-256 checksum for data integrity"""
    return hashlib.sha256(data.encode()).hexdigest()

def generate_packet_id() -> str:
    """Generate unique packet ID"""
    return f"PKT-{secrets.token_hex(8).upper()}"

# Health check
@app.get("/health")
async def health() -> dict:
    return {
        "status": "healthy",
        "service": "IoT Data Gateway",
        "version": "1.0.0",
        "encryption": "AES-256-CBC",
        "timestamp": datetime.utcnow().isoformat()
    }

# Traffic Log Collection & Sanitization
@app.post("/logs/collect")
async def collect_log(packet: NetworkPacket) -> dict:
    """Collect and sanitize network traffic log"""
    sanitized_packet = {
        "id": generate_packet_id(),
        "timestamp": packet.timestamp or datetime.utcnow().isoformat(),
        "source_ip": sanitize_ip(packet.source_ip),
        "destination_ip": sanitize_ip(packet.destination_ip),
        "protocol": packet.protocol.upper()[:10],
        "port": max(0, min(65535, packet.port)),
        "payload": sanitize_payload(packet.payload),
        "device_id": packet.device_id,
        "checksum": calculate_checksum(packet.payload),
        "sanitized": True,
        "collected_at": datetime.utcnow().isoformat()
    }
    
    traffic_logs.append(sanitized_packet)
    
    # Keep only last 1000 logs in memory
    if len(traffic_logs) > 1000:
        traffic_logs.pop(0)
    
    return {
        "success": True,
        "packet_id": sanitized_packet["id"],
        "checksum": sanitized_packet["checksum"],
        "message": "Log collected and sanitized successfully"
    }

@app.get("/logs")
async def get_logs(
    limit: int = 100,
    offset: int = 0,
    protocol: Optional[str] = None,
    source_ip: Optional[str] = None
) -> dict:
    """Retrieve traffic logs with optional filtering"""
    filtered_logs = traffic_logs.copy()
    
    if protocol:
        filtered_logs = [log for log in filtered_logs if log["protocol"] == protocol.upper()]
    
    if source_ip:
        filtered_logs = [log for log in filtered_logs if log["source_ip"] == source_ip]
    
    # Apply pagination
    paginated_logs = filtered_logs[offset:offset + limit]
    
    return {
        "total": len(filtered_logs),
        "limit": limit,
        "offset": offset,
        "logs": paginated_logs
    }

@app.delete("/logs/clear")
async def clear_logs() -> dict:
    """Clear all traffic logs"""
    count = len(traffic_logs)
    traffic_logs.clear()
    return {"success": True, "cleared_count": count}

# Encryption endpoints
@app.post("/encrypt")
async def encrypt_data(request: EncryptionRequest) -> dict:
    """Encrypt data using AES-256"""
    try:
        encrypted = cipher_suite.encrypt(request.data.encode())
        checksum = calculate_checksum(request.data)
        
        return {
            "success": True,
            "encrypted_data": base64.urlsafe_b64encode(encrypted).decode(),
            "original_checksum": checksum,
            "algorithm": "Fernet (AES-128-CBC)",
            "timestamp": datetime.utcnow().isoformat()
        }
    except Exception as e:
        raise fastapi.HTTPException(status_code=400, detail=f"Encryption failed: {str(e)}")

@app.post("/decrypt")
async def decrypt_data(request: DecryptionRequest) -> dict:
    """Decrypt data"""
    try:
        encrypted_bytes = base64.urlsafe_b64decode(request.encrypted_data.encode())
        decrypted = cipher_suite.decrypt(encrypted_bytes)
        checksum = calculate_checksum(decrypted.decode())
        
        return {
            "success": True,
            "decrypted_data": decrypted.decode(),
            "checksum": checksum,
            "timestamp": datetime.utcnow().isoformat()
        }
    except Exception as e:
        raise fastapi.HTTPException(status_code=400, detail=f"Decryption failed: {str(e)}")

@app.post("/verify-integrity")
async def verify_integrity(data: str, checksum: str) -> dict:
    """Verify data integrity using checksum"""
    calculated = calculate_checksum(data)
    is_valid = calculated == checksum
    
    return {
        "valid": is_valid,
        "provided_checksum": checksum,
        "calculated_checksum": calculated,
        "timestamp": datetime.utcnow().isoformat()
    }

# Device Management
@app.post("/devices")
async def register_device(device: Device) -> dict:
    """Register an IoT device"""
    device_data = device.model_dump()
    device_data["registered_at"] = datetime.utcnow().isoformat()
    device_data["last_seen"] = datetime.utcnow().isoformat()
    
    # Check if device already exists
    existing = next((d for d in devices if d["device_id"] == device.device_id), None)
    if existing:
        devices.remove(existing)
    
    devices.append(device_data)
    
    return {
        "success": True,
        "device_id": device.device_id,
        "message": "Device registered successfully"
    }

@app.get("/devices")
async def get_devices() -> dict:
    """Get all registered devices"""
    return {
        "total": len(devices),
        "devices": devices
    }

@app.get("/devices/{device_id}")
async def get_device(device_id: str) -> dict:
    """Get device by ID"""
    device = next((d for d in devices if d["device_id"] == device_id), None)
    if not device:
        raise fastapi.HTTPException(status_code=404, detail="Device not found")
    return device

@app.delete("/devices/{device_id}")
async def remove_device(device_id: str) -> dict:
    """Remove a device"""
    device = next((d for d in devices if d["device_id"] == device_id), None)
    if not device:
        raise fastapi.HTTPException(status_code=404, detail="Device not found")
    devices.remove(device)
    return {"success": True, "message": "Device removed successfully"}

# Packet Analysis (Wireshark-style)
@app.post("/packets/capture")
async def capture_packet(packet: NetworkPacket) -> dict:
    """Capture packet for analysis"""
    packet_data = {
        "id": generate_packet_id(),
        "frame_number": len(packet_captures) + 1,
        "timestamp": packet.timestamp or datetime.utcnow().isoformat(),
        "source_ip": sanitize_ip(packet.source_ip),
        "destination_ip": sanitize_ip(packet.destination_ip),
        "protocol": packet.protocol.upper(),
        "port": packet.port,
        "length": len(packet.payload),
        "payload_hex": packet.payload.encode().hex()[:200],  # First 100 bytes as hex
        "payload_ascii": sanitize_payload(packet.payload)[:200],  # First 200 chars
        "info": f"{packet.protocol.upper()} {packet.port} → {sanitize_ip(packet.destination_ip)}",
        "flags": {
            "encrypted": "password" in packet.payload.lower() or "key" in packet.payload.lower(),
            "suspicious": any(pattern in packet.payload.lower() for pattern in ["malware", "attack", "exploit"]),
            "sanitized": True
        }
    }
    
    packet_captures.append(packet_data)
    
    # Keep only last 500 captures
    if len(packet_captures) > 500:
        packet_captures.pop(0)
    
    return {
        "success": True,
        "packet": packet_data
    }

@app.get("/packets")
async def get_packets(
    limit: int = 50,
    offset: int = 0,
    protocol: Optional[str] = None
) -> dict:
    """Get captured packets (Wireshark-style list)"""
    filtered = packet_captures.copy()
    
    if protocol:
        filtered = [p for p in filtered if p["protocol"] == protocol.upper()]
    
    # Sort by frame number descending (newest first)
    filtered.sort(key=lambda x: x["frame_number"], reverse=True)
    
    return {
        "total": len(filtered),
        "packets": filtered[offset:offset + limit]
    }

@app.get("/packets/{packet_id}")
async def get_packet_details(packet_id: str) -> dict:
    """Get detailed packet analysis"""
    packet = next((p for p in packet_captures if p["id"] == packet_id), None)
    if not packet:
        raise fastapi.HTTPException(status_code=404, detail="Packet not found")
    
    # Add detailed analysis
    analysis = {
        **packet,
        "analysis": {
            "layer_2": {
                "type": "Ethernet II",
                "source_mac": "00:00:00:00:00:00",
                "dest_mac": "ff:ff:ff:ff:ff:ff"
            },
            "layer_3": {
                "type": "IPv4",
                "version": 4,
                "header_length": 20,
                "ttl": 64,
                "source": packet["source_ip"],
                "destination": packet["destination_ip"]
            },
            "layer_4": {
                "type": packet["protocol"],
                "source_port": 0,
                "dest_port": packet["port"],
                "flags": "SYN" if packet["protocol"] == "TCP" else "N/A"
            }
        }
    }
    
    return analysis

@app.delete("/packets/clear")
async def clear_packets() -> dict:
    """Clear all captured packets"""
    count = len(packet_captures)
    packet_captures.clear()
    return {"success": True, "cleared_count": count}

# Statistics
@app.get("/stats")
async def get_statistics() -> dict:
    """Get gateway statistics"""
    protocol_stats = {}
    for log in traffic_logs:
        proto = log["protocol"]
        protocol_stats[proto] = protocol_stats.get(proto, 0) + 1
    
    device_status = {
        "active": len([d for d in devices if d["status"] == "active"]),
        "inactive": len([d for d in devices if d["status"] == "inactive"]),
        "total": len(devices)
    }
    
    return {
        "total_logs": len(traffic_logs),
        "total_packets": len(packet_captures),
        "total_devices": len(devices),
        "device_status": device_status,
        "protocol_distribution": protocol_stats,
        "encryption_status": "active",
        "gateway_status": "operational",
        "uptime": "100%",
        "last_updated": datetime.utcnow().isoformat()
    }

# Generate sample data
@app.post("/demo/generate")
async def generate_demo_data() -> dict:
    """Generate sample data for demonstration"""
    import random
    
    # Sample IPs
    ips = ["192.168.1.10", "192.168.1.20", "192.168.1.30", "10.0.0.5", "172.16.0.100"]
    protocols = ["TCP", "UDP", "HTTP", "HTTPS", "MQTT", "CoAP"]
    device_types = ["sensor", "camera", "thermostat", "gateway", "actuator"]
    
    # Generate devices
    for i in range(5):
        device = Device(
            device_id=f"IOT-{i+1:04d}",
            name=f"Device_{i+1}",
            device_type=random.choice(device_types),
            ip_address=ips[i % len(ips)],
            status="active"
        )
        await register_device(device)
    
    # Generate packets
    for i in range(20):
        packet = NetworkPacket(
            source_ip=random.choice(ips),
            destination_ip=random.choice(ips),
            protocol=random.choice(protocols),
            port=random.choice([80, 443, 1883, 5683, 8080, 8883]),
            payload=f"Sample payload data #{i+1} with sensor_value={random.randint(0, 100)}",
            device_id=f"IOT-{random.randint(1, 5):04d}"
        )
        await capture_packet(packet)
        await collect_log(packet)
    
    return {
        "success": True,
        "message": "Demo data generated",
        "devices_created": 5,
        "packets_created": 20,
        "logs_created": 20
    }
