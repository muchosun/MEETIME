import { List, Map } from "lucide-react";
import L, { type LatLngExpression } from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { DemoUser, HostOffer, VisibilityStatus } from "../domain/types";

type Props = {
  users: DemoUser[];
  viewerVisibility: VisibilityStatus;
  viewerHostOffer: HostOffer;
  activeHostState?: { hostId: string; state: "requested" | "busy" };
  onSetVisibility: (visibility: VisibilityStatus) => void;
  onSelect: (user: DemoUser) => void;
};

export function DiscoverScreen({ users, viewerVisibility, viewerHostOffer, activeHostState, onSetVisibility, onSelect }: Props) {
  const [view, setView] = useState<"map" | "list">("map");
  const visibleNow = viewerVisibility !== "hidden";
  const acceptingRequests = viewerHostOffer.acceptingRequests;
  const enabledSlots = viewerHostOffer.slots.filter((slot) => slot.enabled).length;
  const startingPrice = Math.min(...viewerHostOffer.prices.filter((price) => price.enabled).map((price) => price.time));
  const hostState = (user: DemoUser) => (activeHostState?.hostId === user.id ? activeHostState.state : undefined);

  return (
    <section className="screen">
      <div className="screen-header">
        <div>
          <p className="eyebrow">Nearby</p>
          <h2>People available today</h2>
        </div>
        <span className={visibleNow && acceptingRequests ? "status-dot" : "status-dot muted-status"}>
          {visibleNow && acceptingRequests ? "Live" : visibleNow ? "Paused" : "Hidden"}
        </span>
      </div>

      <div className={visibleNow ? "publish-card publish-card-live" : "publish-card"}>
        <span>{visibleNow ? (acceptingRequests ? "You are visible" : "Visible, requests paused") : "You are verified"}</span>
        <strong>
          {visibleNow && !acceptingRequests
            ? "Requests paused"
            : viewerVisibility === "live"
              ? "Live now on the map"
              : viewerVisibility === "today"
                ? "Visible today"
                : "Ready to publish"}
        </strong>
        <small>
          {visibleNow && acceptingRequests
            ? `Nearby users can book ${enabledSlots} open slots from ${startingPrice} TIME.`
            : visibleNow
              ? "Your profile stays discoverable, but booking requests are temporarily closed."
            : "Switch visibility on when you want people nearby to find you."}
        </small>
        <div className="mini-actions">
          <button className={viewerVisibility === "live" ? "active" : ""} onClick={() => onSetVisibility("live")} type="button">
            Live now
          </button>
          <button className={viewerVisibility === "today" ? "active" : ""} onClick={() => onSetVisibility("today")} type="button">
            Today
          </button>
          <button className={viewerVisibility === "hidden" ? "active" : ""} onClick={() => onSetVisibility("hidden")} type="button">
            Hide
          </button>
        </div>
      </div>

      <div className="view-switch" aria-label="Nearby view">
        <button className={view === "map" ? "active" : ""} onClick={() => setView("map")} type="button">
          <Map size={15} />
          Map
        </button>
        <button className={view === "list" ? "active" : ""} onClick={() => setView("list")} type="button">
          <List size={15} />
          List
        </button>
      </div>

      {view === "map" && (
        <LiveNearbyMap users={users} hostState={hostState} onSelect={onSelect} />
      )}

      <div className={view === "map" ? "list compact-list" : "list"}>
        {users.map((user) => {
          const state = hostState(user);
          return (
            <button
              key={user.id}
              className={["person-row", state ? `person-row-${state}` : ""].filter(Boolean).join(" ")}
              onClick={() => onSelect(user)}
              type="button"
              aria-label={`Open ${user.name}`}
            >
              <img src={user.avatar} alt="" />
              <span>
                <strong>
                  {user.name}, {user.age}
                </strong>
                <small>
                  {user.distanceKm} km · {state === "busy" ? "Busy now" : state === "requested" ? "Request pending" : user.status}
                </small>
              </span>
              <b>{state === "busy" ? "Busy" : state === "requested" ? "Pending" : `${user.prices[0].time} TIME`}</b>
            </button>
          );
        })}
      </div>
    </section>
  );
}

type HostState = "requested" | "busy" | undefined;

const mapCenter: LatLngExpression = [25.0797, 55.1394];

function LiveNearbyMap({
  users,
  hostState,
  onSelect
}: {
  users: DemoUser[];
  hostState: (user: DemoUser) => HostState;
  onSelect: (user: DemoUser) => void;
}) {
  const mapNodeRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!mapNodeRef.current || mapRef.current) return;

    const map = L.map(mapNodeRef.current, {
      attributionControl: false,
      center: mapCenter,
      doubleClickZoom: false,
      maxZoom: 16,
      minZoom: 13,
      scrollWheelZoom: false,
      zoom: 14,
      zoomControl: true
    });

    createLocalDarkTileLayer().addTo(map);
    L.circle(mapCenter, {
      className: "meet-map-radius",
      color: "#4d8cff",
      fillColor: "#1e6bff",
      fillOpacity: 0.07,
      opacity: 0.22,
      radius: 1850,
      weight: 1
    }).addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markerLayerRef.current?.remove();
    const layer = L.layerGroup().addTo(map);
    markerLayerRef.current = layer;

    L.marker(mapCenter, {
      icon: L.divIcon({
        className: "meet-map-you",
        html: "<span></span>",
        iconAnchor: [10, 10],
        iconSize: [20, 20]
      }),
      interactive: false
    }).addTo(layer);

    users.forEach((user) => {
      const state = hostState(user);
      const marker = L.marker(userToLatLng(user), {
        icon: L.divIcon({
          className: ["meet-map-marker", state ? `meet-map-marker-${state}` : ""].filter(Boolean).join(" "),
          html: `<img src="${user.avatar}" alt=""><span>${state === "busy" ? "Busy" : state === "requested" ? "Req" : `${user.prices[0].time}T`}</span>`,
          iconAnchor: [25, 25],
          iconSize: [50, 50]
        }),
        keyboard: false
      });

      marker.on("click", () => onSelect(user));
      marker.addTo(layer);
    });
  }, [hostState, onSelect, users]);

  return (
    <div className="map-card">
      <div className="map-copy">
        <span>Live map</span>
        <strong>Dubai Marina</strong>
        <small>{users.length} verified TIME holders nearby</small>
      </div>
      <div ref={mapNodeRef} className="meet-leaflet-map" aria-label="Live nearby map" />
    </div>
  );
}

function userToLatLng(user: DemoUser): LatLngExpression {
  const lat = 25.0797 - (user.location.y - 50) * 0.00082;
  const lng = 55.1394 + (user.location.x - 50) * 0.00108;
  return [lat, lng];
}

function createLocalDarkTileLayer() {
  const GridLayer = L.GridLayer.extend({
    createTile(coords: L.Coords) {
      const tile = document.createElement("div");
      tile.className = "local-map-tile";
      tile.innerHTML = `<i class="road road-a"></i><i class="road road-b"></i><i class="road road-c"></i><em>${coords.z}:${coords.x}:${coords.y}</em>`;
      return tile;
    }
  });

  const layer = new GridLayer();
  layer.options.tileSize = 128;
  return layer;
}
