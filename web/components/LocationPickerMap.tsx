"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Search } from "lucide-react";

const customIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

interface LocationPickerProps {
  initialLat?: number;
  initialLng?: number;
  onLocationSelect: (lat: number, lng: number) => void;
}

function LocationMarker({ position, setPosition, onLocationSelect }: any) {
  const map = useMapEvents({
    click(e) {
      setPosition(e.latlng);
      onLocationSelect(e.latlng.lat, e.latlng.lng);
      map.flyTo(e.latlng, map.getZoom());
    },
  });

  const markerRef = useRef<any>(null);
  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker != null) {
          const latlng = marker.getLatLng();
          setPosition(latlng);
          onLocationSelect(latlng.lat, latlng.lng);
        }
      },
    }),
    [setPosition, onLocationSelect],
  );

  return position === null ? null : (
    <Marker
      draggable={true}
      eventHandlers={eventHandlers}
      position={position}
      ref={markerRef}
      icon={customIcon}
    >
      <Popup>Pindahkan pin atau klik peta untuk menyesuaikan.</Popup>
    </Marker>
  );
}

// Komponen helper untuk menggerakkan peta dari luar (setelah pencarian)
function MapController({ center }: { center: {lat: number, lng: number} }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, 15);
  }, [center, map]);

  // Memperbaiki error Leaflet (grey tiles) dengan memaksa kalkulasi ulang ukuran saat dimuat
  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 250);
    return () => clearTimeout(timer);
  }, [map]);

  return null;
}

export default function LocationPickerMap({ initialLat = -6.200000, initialLng = 106.816666, onLocationSelect }: LocationPickerProps) {
  const [mounted, setMounted] = useState(false);
  const [position, setPosition] = useState<any>({ lat: initialLat, lng: initialLng });
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <div className="w-full h-56 bg-gray-100 animate-pulse rounded-xl flex items-center justify-center text-gray-400 text-xs">Memuat Peta...</div>;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&q=${encodeURIComponent(searchQuery)}`);
      const data = await res.json();
      
      if (data && data.length > 0) {
        const topResult = data[0];
        const locationName = topResult.display_name.toLowerCase();
        
        // Memeriksa apakah lokasi masuk wilayah operasional Malang / Surabaya
        const isOperationalArea = locationName.includes("malang") || locationName.includes("surabaya");

        if (!isOperationalArea) {
          alert("Yth. Pengguna, mohon maaf saat ini layanan Taniga masih dalam tahap pengembangan dan khusus difokuskan pada wilayah operasional Malang dan Surabaya saja. Harap pilih lokasi di area tersebut.");
          return;
        }

        const { lat, lon } = topResult;
        const newPos = { lat: parseFloat(lat), lng: parseFloat(lon) };
        setPosition(newPos);
        onLocationSelect(newPos.lat, newPos.lng);
      } else {
        alert("Lokasi tidak ditemukan. Coba kata kunci yang lebih spesifik.");
      }
    } catch (err) {
      console.error(err);
      alert("Gagal mencari lokasi.");
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input 
          type="text" 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSearch(e as any);
            }
          }}
          placeholder="Cari nama jalan atau kota..." 
          className="flex-1 text-sm px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-taniga-mint focus:border-taniga-emerald"
        />
        <button 
          type="button" 
          onClick={handleSearch}
          disabled={isSearching}
          className="px-3 py-2 bg-taniga-emerald text-white rounded-lg flex items-center justify-center hover:bg-taniga-pine transition-colors disabled:opacity-50"
        >
          {isSearching ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : <Search className="w-4 h-4" />}
        </button>
      </div>

      <div className="w-full h-56 rounded-xl overflow-hidden shadow-inner border border-gray-200 relative z-0">
        <MapContainer center={[position.lat, position.lng]} zoom={13} scrollWheelZoom={true} className="w-full h-full relative z-0">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapController center={position} />
          <LocationMarker position={position} setPosition={setPosition} onLocationSelect={onLocationSelect} />
        </MapContainer>
      </div>
    </div>
  );
}
