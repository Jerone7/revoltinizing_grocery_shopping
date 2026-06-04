import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./LocationPicker.css";

// Fix leaflet default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
    iconUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
    shadowUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const defaultCenter = [11.3649089, 77.7480554]; // erode

function MapClickHandler({ onMapClick }) {
    useMapEvents({
        click(e) {
            onMapClick(e.latlng);
        },
    });
    return null;
}

const LocationPicker = ({ onSelect, onClose }) => {
    const [position, setPosition] = useState(null);
    const [address, setAddress] = useState("");
    const [loading, setLoading] = useState(false);

    const handleMapClick = async (latlng) => {
        setPosition([latlng.lat, latlng.lng]);
        setLoading(true);
        try {
            const res = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latlng.lat}&lon=${latlng.lng}`
            );
            const data = await res.json();
            setAddress(
                data.display_name || `${latlng.lat.toFixed(4)}, ${latlng.lng.toFixed(4)}`
            );
        } catch {
            setAddress(`${latlng.lat.toFixed(4)}, ${latlng.lng.toFixed(4)}`);
        }
        setLoading(false);
    };

    // Try to get user's current location on mount
    useEffect(() => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    const latlng = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                    handleMapClick(latlng);
                },
                () => { } // user denied, keep default
            );
        }
    }, []);

    return (
        <div className="location-picker-overlay" onClick={onClose}>
            <div
                className="location-picker-modal"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="location-picker-header">
                    <h3>📍 Select delivery location</h3>
                    <button className="location-picker-close" onClick={onClose}>
                        ×
                    </button>
                </div>

                <div className="location-picker-map">
                    <MapContainer
                        center={position || defaultCenter}
                        zoom={13}
                        style={{ height: "100%", width: "100%" }}
                        scrollWheelZoom={true}
                    >
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        <MapClickHandler onMapClick={handleMapClick} />
                        {position && <Marker position={position} />}
                    </MapContainer>
                </div>

                <div className="location-picker-footer">
                    <div className="location-picker-address">
                        {loading ? (
                            "📍 Finding address..."
                        ) : address ? (
                            <>
                                <span>📍</span> {address}
                            </>
                        ) : (
                            "Click on the map to select your delivery location"
                        )}
                    </div>
                    <button
                        className="location-picker-confirm"
                        disabled={!position}
                        onClick={() => {
                            const shortAddr =
                                address.length > 40 ? address.substring(0, 40) + "..." : address;
                            onSelect({ lat: position[0], lng: position[1], address: shortAddr });
                        }}
                    >
                        Confirm Location
                    </button>
                </div>
            </div>
        </div>
    );
};

export default LocationPicker;
