"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnchoredMenu, ToolbarDropdown } from "./AnchoredMenu";
import { BASEMAPS, MapView, NLCD_MAX_ZOOM, NLCD_YEARS, ORTHO_LAYERS, type Basemap, type MapBounds, type MapFocus, type MapViewState, type OrthoLayer } from "./MapView";
import {
  MORE_WORLDS,
  PRIMARY_WORLDS,
  SUNSPOT_BYWAY,
  WORLD_CAMERAS,
  formatWorldCoords,
  parseWorld,
  worldLabel,
  type SkySurvey,
  type WorldId,
} from "@/lib/worlds";
import { VerifyPlaces, type DraftPlace } from "./VerifyPlaces";
import { archiveCredit, itemLocation, mediaTypeLabel, pinCreditLine } from "@/lib/credit";
import { parseRouteCoords, type RouteCoord } from "@/lib/route";
import { SUMMIT_COLLECTION_NAME } from "@/lib/summit-seed";
import { GROK_BOT_PROMPT } from "@/lib/grok-prompt";
import { isArticleStory, isBookItem, isStoryMapItem, isSubstackStory, storyReadLabel, storySourceLabel, storyText } from "@/lib/stories";
import {
  CATEGORIES,
  CATEGORY_COLORS,
  CATEGORY_LABELS,
  LICENSE_LABELS,
  MEDIA_KEYWORD_COLORS,
  SUBJECT_TAG_COLORS,
  SUBJECT_TAGS,
  type ContributorRoll,
  type License,
  type MediaItem,
  type RelatedPlace,
  type Verification,
} from "@/lib/types";
import { parseRelatedPlaces } from "@/lib/places";
import {
  CultureDrawer,
  HistoricPanel,
  PrintModal,
  ShareModal,
  SongPlayer,
  type NowPlaying,
  type SongPlayerHandle,
  SupplyStepper,
  ThenNowSlider,
  TourPicker,
  TourPlayer,
  confidenceLabel,
} from "./Pass4Chrome";
import { GUIDE_CARDS, MastheadPillRow, guideColor, type GuideMode } from "./GuidePanel";
import { GENRE_COLORS, MUSIC_GENRES } from "@/lib/music-genres";
import { LITERARY_GENRE_COLORS } from "@/lib/literary-genres";
import { SourceBadge } from "./SourceBadge";
import { GrokLookup } from "./GrokLookup";
import { CascadeActions, EventPreview, EventsCalendar, LayerManager, MapStudio, StoriesShelf, StoryPreview, UploadPreview, UploadWizard, WorldPreview, WorldsExplorer } from "./Pass6Panels";
import { ArtistBirthplacePopup, ListeningRoom } from "./ListeningRoom";
import { ReadingRoom } from "./ReadingRoom";
import { ViewingRoom } from "./ViewingRoom";
import { FILM_GENRE_COLORS } from "@/lib/film-genres";
import { exportPosterCard } from "@/lib/poster-card";
import { OrthomosaicPanel } from "./OrthomosaicPanel";
import type { MmeMap, MmeReviewGate } from "@/lib/mme-types";
import { ExplorePanel } from "./ExplorePanel";
import { DroneFlightCard } from "./DroneFlightCard";
import { GrokMark, MatterportMark } from "./BrandPills";
import { flightFromProps, flightMatches, uniqueSorted, type DroneFilters } from "@/lib/airdata";
import type { SongContext } from "@/lib/song-context";
import { emptyPayload, type CustomMapPayload, type MapMode } from "@/lib/custom-maps";
import { EVENT_COLORS, type CommunityEvent } from "@/lib/events";
import { VECTOR_LAYERS, type VectorLayerId } from "@/lib/vector-layers";
import { exportMapPng } from "@/lib/map-png";
import stateStats from "@/lib/state-stats.json";
import type { StoryTour } from "@/lib/tours";
import type { SupplyChain } from "@/lib/types";
import { IMPORT_SCHEMA } from "@/lib/schema";
import {
  formatArea,
  formatBearing,
  formatDistance,
  lastSegment,
  pathLengthMeters,
  polygonAreaM2,
  type MeasurePoint,
} from "@/lib/measure";

const NOW = new Date().getFullYear();
const STATUS_LABEL: Record<string, string> = {
  exact_georeferenced: "Exact georeferenced",
  community_verified: "Community verified",
  candidate: "Candidate",
  unplaced: "Unplaced",
};

type Filters = {
  yearStart: number;
  yearEnd: number;
  tags: string[];
  media: string[];
  alteration: string[];
  status: string[];
  categories: string[];
  contributor: string | null;
  collection: string | null;
  sources: string[];
};

const emptyContribute = {
  title: "",
  media_type: "photo",
  capture_date: "",
  capture_date_end: "",
  date_precision: "year",
  lat: "",
  lon: "",
  spatial_accuracy_m: "50",
  camera_heading_deg: "",
  original_format: "print",
  alteration_flag: "unedited_scan",
  license: "public_domain" as License,
  provenance: "",
  source_url: "",
  image_url: "",
  video_url: "",
  embed_url: "",
  route_coords: "",
  excerpt: "",
  matterport_url: "",
  related_places: "",
  youtube_id: "",
  gutenberg_url: "",
  supply_json: "",
  contributor_name: "",
  contributor_handle: "",
  collection_name: "",
  world: "earth",
  category: "home_movies_family",
  evidence_notes: "",
  tags: [] as string[],
  attested: false,
};

function formatCueLabel(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function spotifyEmbed(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.hostname !== "open.spotify.com") return null;
    const parts = url.pathname.split("/").filter(Boolean);
    const kind = parts[0] === "embed" ? parts[1] : parts[0];
    const id = parts[0] === "embed" ? parts[2] : parts[1];
    if (!kind || !id || !/^[A-Za-z0-9]+$/.test(id)) return null;
    if (!["track", "album", "playlist", "episode"].includes(kind)) return null;
    return `https://open.spotify.com/embed/${kind}/${id}`;
  } catch {
    return null;
  }
}

export function ArchiveApp() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ item: MediaItem; verifications: Verification[] } | null>(null);
  const [globe, setGlobe] = useState(false);
  const [world, setWorld] = useState<WorldId>("earth");
  const [skySurvey, setSkySurvey] = useState<SkySurvey>("mellinger");
  const [moreWorldsOpen, setMoreWorldsOpen] = useState(false);
  const [cleanMap, setCleanMap] = useState(false);
  const [pass4Panel, setPass4Panel] = useState<"culture" | "supply" | "maps" | "tours" | null>(null);
  const [supplyIndex, setSupplyIndex] = useState(0);
  const [htmcOn, setHtmcOn] = useState(false);
  const [htmcYear, setHtmcYear] = useState(1960);
  const [htmcOpacity, setHtmcOpacity] = useState(0.72);
  const [ohmOn, setOhmOn] = useState(false);
  const [ohmYear, setOhmYear] = useState(1935);
  const [iiifUrl, setIiifUrl] = useState("");
  const [iiifOpacity, setIiifOpacity] = useState(0.7);
  const [lidarOn, setLidarOn] = useState(false);
  const [lidarFunction, setLidarFunction] = useState<"Hillshade Multidirectional" | "Hillshade Gray" | "Slope Map">("Hillshade Multidirectional");
  const [lidarOpacity, setLidarOpacity] = useState(0.5);
  const [lidarSwipe, setLidarSwipe] = useState(false);
  const [tour, setTour] = useState<StoryTour | null>(null);
  const [tourStop, setTourStop] = useState(0);
  const [tourPlaying, setTourPlaying] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [songsMode, setSongsMode] = useState(false);
  const [nowPlaying, setNowPlaying] = useState<NowPlaying | null>(null);
  const [songPhoneView, setSongPhoneView] = useState<{ open: boolean; zone: "video" | "map" }>({ open: false, zone: "video" });
  const onPhoneSongView = useCallback((state: { open: boolean; zone: "video" | "map"; target: { lat: number; lng: number } | null }) => {
    setSongPhoneView((current) => current.open === state.open && current.zone === state.zone ? current : { open: state.open, zone: state.zone });
    if (state.open && state.zone === "map" && state.target) {
      setFocus({ center: [state.target.lng, state.target.lat], zoom: 6, nonce: Date.now() });
    }
  }, []);
  const onPhoneMovieView = useCallback((state: { open: boolean; zone: "video" | "map" }) => {
    setSongPhoneView((current) => current.open === state.open && current.zone === state.zone ? current : state);
  }, []);
  const songPlayerRef = useRef<SongPlayerHandle | null>(null);
  const urlReady = useRef(false);
  const cleanSnapshot = useRef<{
    toolbarCollapsed: boolean;
    filtersOpen: boolean;
    filtersCollapsed: boolean;
    timelineOpen: boolean;
    nlcdCollapsed: boolean;
    legendCollapsed: boolean;
    drawerCollapsed: boolean;
    savedOpen: boolean;
    layersOpen: boolean;
    menuOpen: boolean;
    pass4Panel: "culture" | "supply" | "maps" | "tours" | null;
  } | null>(null);
  const [terrain, setTerrain] = useState(false);
  const [measureOn, setMeasureOn] = useState(false);
  const [measureMode, setMeasureMode] = useState<"distance" | "area">("distance");
  const [measurePoints, setMeasurePoints] = useState<MeasurePoint[]>([]);
  const [basemap, setBasemap] = useState<Basemap>("esri-imagery");
  const [landmarkLabels, setLandmarkLabels] = useState(true);
  const [marsShade, setMarsShade] = useState(false);
  const [toolbarMenu, setToolbarMenu] = useState<string | null>(null);
  const [listeningTab, setListeningTab] = useState<"silent" | "boomer" | "genx" | "millennial" | "places" | "top10" | null>(null);
  const [listeningAtlas, setListeningAtlas] = useState<"places" | "birthplaces" | "both">("places");
  const closeToolbarMenu = useCallback(() => setToolbarMenu(null), []);
  const closeMoreWorlds = useCallback(() => setMoreWorldsOpen(false), []);
  const [detailTab, setDetailTab] = useState<"info" | "walkthrough" | "grok">("info");
  const [matterportFull, setMatterportFull] = useState(false);
  const [ortho, setOrtho] = useState<OrthoLayer>("none");
  const [buildings, setBuildings] = useState(false);
  const [mapView, setMapView] = useState<MapViewState | null>(null);
  const [savedOpen, setSavedOpen] = useState(false);
  const [viewer, setViewer] = useState<{ signedIn: boolean; name?: string; email?: string | null; simulated?: boolean }>({ signedIn: false });
  const [savedItems, setSavedItems] = useState<{ id: string; item_id: string; label: string | null }[]>([]);
  const [savedViews, setSavedViews] = useState<{ id: string; label: string | null; view_json: Record<string, unknown> }[]>([]);
  const [scanPlaces, setScanPlaces] = useState<DraftPlace[]>([]);
  const [scanBusy, setScanBusy] = useState(false);
  const [linkedPlace, setLinkedPlace] = useState<RelatedPlace | null>(null);
  const [clusterPins, setClusterPins] = useState(true);
  const [nlcdEnabled, setNlcdEnabled] = useState(false);
  const [nlcdYear, setNlcdYear] = useState(NLCD_YEARS[NLCD_YEARS.length - 1] ?? 2025);
  const [nlcdOpacity, setNlcdOpacity] = useState(0.55);
  const [nlcdCompare, setNlcdCompare] = useState(false);
  const [nlcdYearLeft, setNlcdYearLeft] = useState(1985);
  const [nlcdYearRight, setNlcdYearRight] = useState(NLCD_YEARS[NLCD_YEARS.length - 1] ?? 2025);
  const [nlcdSwipeOn, setNlcdSwipeOn] = useState(true);
  const [nlcdAbSide, setNlcdAbSide] = useState<"left" | "right">("left");
  const [mapZoom, setMapZoom] = useState(1.6);
  const [mapBounds, setMapBounds] = useState<MapBounds | null>(null);
  const [filterByView, setFilterByView] = useState(true);
  const nlcdAvailable = mapZoom <= NLCD_MAX_ZOOM;
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [phone, setPhone] = useState(false);
  const [layersOpen, setLayersOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(true);
  const [filtersCollapsed, setFiltersCollapsed] = useState(false);
  const [nlcdCollapsed, setNlcdCollapsed] = useState(true);
  const [legendCollapsed, setLegendCollapsed] = useState(false);
  const [drawerCollapsed, setDrawerCollapsed] = useState(false);
  const [toolbarCollapsed, setToolbarCollapsed] = useState(false);
  const sheetDragY = useRef<number | null>(null);
  const [filters, setFilters] = useState<Filters>({
    yearStart: 1826,
    yearEnd: NOW,
    tags: [],
    media: [],
    alteration: [],
    status: [],
    categories: [],
    contributor: null,
    collection: null,
    sources: [],
  });
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [modal, setModal] = useState<"contribute" | "guide" | "contributors" | "gis" | null>(null);
  const [copiedGis, setCopiedGis] = useState("");
  const [contributeMode, setContributeMode] = useState<"single" | "batch">("single");
  const [form, setForm] = useState(emptyContribute);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [geoFile, setGeoFile] = useState<File | null>(null);
  const [stillFiles, setStillFiles] = useState<FileList | null>(null);
  const [placing, setPlacing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [contributors, setContributors] = useState<ContributorRoll[]>([]);
  const [localGeojson, setLocalGeojson] = useState<{ type: string; features?: unknown[] } | null>(null);
  const [verifyNote, setVerifyNote] = useState("");
  const [suggestLat, setSuggestLat] = useState("");
  const [suggestLon, setSuggestLon] = useState("");
  const [suggestHeading, setSuggestHeading] = useState("");
  const [takedownNote, setTakedownNote] = useState("");
  const [copied, setCopied] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [photoZoom, setPhotoZoom] = useState(1);
  const [photoPan, setPhotoPan] = useState({ x: 0, y: 0 });
  const photoDrag = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const pinchStart = useRef<{ distance: number; zoom: number } | null>(null);
  const [drawingRoute, setDrawingRoute] = useState(false);
  const [routePlayback, setRoutePlayback] = useState<{ id: string; progress: number } | null>(null);
  const [guideOpen, setGuideOpen] = useState(true);
  const [studyOpen, setStudyOpen] = useState(true);
  const [funOpen, setFunOpen] = useState(true);
  const [hideGuide, setHideGuide] = useState(false);
  const [guideMode, setGuideMode] = useState<GuideMode | "all" | null>(null);
  const [guideStepsOpen, setGuideStepsOpen] = useState(false);
  const [birthYear, setBirthYear] = useState(1968);
  const [madeYouMode, setMadeYouMode] = useState<"songs" | "books" | "movies">("songs");
  const studioSnapshot = useRef<{
    basemap: Basemap;
    droneOn: boolean;
    eventsOn: boolean;
    timelineOpen: boolean;
    nlcdEnabled: boolean;
    lidarOn: boolean;
    htmcOn: boolean;
    ohmOn: boolean;
    mmeOn: boolean;
    vectorOn: import("@/lib/vector-layers").VectorLayerId[];
  } | null>(null);
  const [listeningMapOpen, setListeningMapOpen] = useState(false);
  const [roadsNote, setRoadsNote] = useState("");
  const [exploreCategory, setExploreCategory] = useState<string | null>(null);
  const [exploreMediaTab, setExploreMediaTab] = useState<"all" | "photo" | "film" | "scan">("all");
  const [songPins, setSongPins] = useState<RelatedPlace[]>([]);
  const [songMapCaption, setSongMapCaption] = useState("");
  const [atlasPins, setAtlasPins] = useState<import("@/lib/music-atlas").AtlasPin[]>([]);
  const atlasPinsRef = useRef(atlasPins);
  atlasPinsRef.current = atlasPins;
  const [artistPopupId, setArtistPopupId] = useState<string | null>(null);
  const [artistFilterId, setArtistFilterId] = useState<string | null>(null);
  const [playAtlasId, setPlayAtlasId] = useState<string | null>(null);
  const [atlasBuffer, setAtlasBuffer] = useState<{ lat: number; lng: number; miles: number } | null>(null);
  const [atlasPick, setAtlasPick] = useState(false);
  const [atlasBufferCenter, setAtlasBufferCenter] = useState<{ lat: number; lng: number } | null>(null);
  const [droneOn, setDroneOn] = useState(false);
  const [dronePoints, setDronePoints] = useState<GeoJSON.FeatureCollection | null>(null);
  const [droneTracks, setDroneTracks] = useState<GeoJSON.FeatureCollection | null>(null);
  const [droneFilters, setDroneFilters] = useState<DroneFilters>({ region: "", year: "", drone: "" });
  const [droneSelectedId, setDroneSelectedId] = useState<string | null>(null);
  const [mmeOn, setMmeOn] = useState(false);
  const [mmeMaps, setMmeMaps] = useState<MmeMap[]>([]);
  const [mmePrivateIncluded, setMmePrivateIncluded] = useState(false);
  const [mmeGates, setMmeGates] = useState<Record<MmeReviewGate, boolean>>({
    public_safe: true,
    client_utility: true,
    private_personal_gpw: false,
    private_cultural_restricted: false,
  });
  const [mmeSelectedId, setMmeSelectedId] = useState<string | null>(null);
  const [mmeOpacity, setMmeOpacity] = useState(0.85);
  const [mmeDemMode, setMmeDemMode] = useState<"rgb" | "dem" | "both">("rgb");
  const [mmeDemOpacity, setMmeDemOpacity] = useState(0.75);
  const [guidePreview, setGuidePreview] = useState<
    | { kind: "song"; id: string }
    | { kind: "story"; id: string }
    | { kind: "event"; id: string }
    | { kind: "world"; id: WorldId }
    | { kind: "upload"; step: number }
    | null
  >(null);
  const [uploadStep, setUploadStep] = useState(1);
  const modeAccent = guideColor(guideMode);
  const [showRouteLines, setShowRouteLines] = useState(false);
  const [layerFilter, setLayerFilter] = useState<"all" | "raster" | "vector">("all");
  const [vectorOn, setVectorOn] = useState<VectorLayerId[]>([]);
  const [vectorData, setVectorData] = useState<GeoJSON.FeatureCollection | null>(null);
  const [vectorErrors, setVectorErrors] = useState<Record<string, string>>({});
  const [vectorPopup, setVectorPopup] = useState<{ name: string; layer: string; lat: number; lng: number; props: Record<string, unknown> } | null>(null);
  const [eventsOn, setEventsOn] = useState(false);
  const [eventsOpen, setEventsOpen] = useState(false);
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [eventView, setEventView] = useState<"month" | "list">("month");
  const [eventPlacing, setEventPlacing] = useState(false);
  const [eventDraft, setEventDraft] = useState({ title: "", starts_at: "", category: "community", description: "", url: "", venue: "", lat: "", lon: "" });
  const [eventMessage, setEventMessage] = useState("");
  const [studioMode, setStudioMode] = useState<MapMode>("regions");
  const [studioPayload, setStudioPayload] = useState<CustomMapPayload>(emptyPayload);
  const [studioTitle, setStudioTitle] = useState("Where I've Lived");
  const [studioSubtitle, setStudioSubtitle] = useState("");
  const [studioCredit, setStudioCredit] = useState("");
  const [studioCategory, setStudioCategory] = useState("lived");
  const [studioRegions, setStudioRegions] = useState<GeoJSON.FeatureCollection | null>(null);
  const [studioSavedId, setStudioSavedId] = useState<string | null>(null);
  const [studioMessage, setStudioMessage] = useState("");
  const [uploadPlaced, setUploadPlaced] = useState<{ lat: string; lon: string } | null>(null);
  const [uploadDraft, setUploadDraft] = useState<{ title: string; category: string; kind: string; previewUrl: string | null; lat: string; lon: string }>({ title: "", category: "", kind: "photo", previewUrl: null, lat: "", lon: "" });
  const [uploadBanner, setUploadBanner] = useState("");
  const [uploadStops, setUploadStops] = useState<import("./VerifyPlaces").DraftPlace[]>([]);
  const [contributorMaps, setContributorMaps] = useState<{ id: string; title: string; contributor_name: string }[]>([]);

  function closeModal() {
    setModal(null);
    setPlacing(false);
    setDrawingRoute(false);
  }

  function routeDraftPoints(): RouteCoord[] {
    return parseRouteCoords(form.route_coords) ?? [];
  }

  useEffect(() => {
    setLightboxOpen(false);
    setPhotoZoom(1);
    setPhotoPan({ x: 0, y: 0 });
    setDetailTab("info");
    setMatterportFull(false);
    setRoutePlayback(null);
  }, [selectedId]);

  useEffect(() => {
    if (!lightboxOpen) {
      setPhotoZoom(1);
      setPhotoPan({ x: 0, y: 0 });
    }
  }, [lightboxOpen]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen]);

  function revealModalStatus() {
    requestAnimationFrame(() => {
      document.querySelector(".modal")?.scrollTo({ top: 0 });
    });
  }

  async function refresh() {
    const res = await fetch("/api/items");
    const data = (await res.json()) as { items: MediaItem[] };
    setItems(data.items ?? []);
  }

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const apply = () => {
      const nextPhone = media.matches;
      setPhone(nextPhone);
      setLayersOpen(false);
      setMenuOpen(false);
      setFiltersCollapsed(false);
      setDrawerCollapsed(false);
      setFiltersOpen(false);
      setTimelineOpen(!nextPhone);
      setFiltersCollapsed(true);
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    const hide = window.localStorage.getItem("hea-guide-hide") === "1";
    setHideGuide(hide);
    setGuideOpen(!hide);
    setStudyOpen(!hide);
    setFunOpen(!hide);
  }, []);

  useEffect(() => {
    if (!eventsOn && !eventsOpen) return;
    fetch("/api/events")
      .then((res) => res.json())
      .then((data) => setEvents(data.events ?? []))
      .catch(() => setEventMessage("Could not load events."));
  }, [eventsOn, eventsOpen]);

  const vectorCache = useRef(new globalThis.Map<string, GeoJSON.Feature[]>());
  const [vectorLoading, setVectorLoading] = useState<string[]>([]);
  useEffect(() => {
    if (world !== "earth" || !mapBounds) return;
    const ids = vectorOn.filter((id) => id !== "osm-overlays" && id !== "ohm-timeline" && id !== "scale-roads");
    if (!ids.length) {
      if (!vectorOn.includes("scale-roads")) setVectorData(null);
      setVectorLoading([]);
      return;
    }
    const bbox = `${mapBounds.west.toFixed(3)},${mapBounds.south.toFixed(3)},${mapBounds.east.toFixed(3)},${mapBounds.north.toFixed(3)}`;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setVectorLoading(ids);
      Promise.all(ids.map(async (id) => {
        const def = VECTOR_LAYERS.find((layer) => layer.id === id);
        if (def?.minZoom && mapZoom < def.minZoom) return { id, error: "Zoom in to load this layer", features: [] as GeoJSON.Feature[] };
        const cacheKey = `${id}:${bbox}:${mapZoom.toFixed(1)}`;
        const cached = vectorCache.current.get(cacheKey);
        if (cached) return { id, error: "", features: cached };
        const timeout = window.setTimeout(() => controller.abort(), 9000);
        try {
          const res = await fetch(`/api/vectors/${id}?bbox=${encodeURIComponent(bbox)}`, { signal: controller.signal });
          const data = await res.json() as { features?: GeoJSON.Feature[]; error?: string };
          const features = data.features ?? [];
          if (!data.error && res.ok) vectorCache.current.set(cacheKey, features);
          return { id, error: data.error ?? (res.ok ? "" : "Layer unavailable"), features };
        } catch (error) {
          if (controller.signal.aborted) return { id, error: "", features: [] as GeoJSON.Feature[], aborted: true };
          return { id, error: error instanceof Error ? error.message : "Layer unavailable", features: [] as GeoJSON.Feature[] };
        } finally {
          window.clearTimeout(timeout);
        }
      })).then((rows) => {
        if (controller.signal.aborted) return;
        const errors: Record<string, string> = {};
        const features: GeoJSON.Feature[] = [];
        for (const row of rows) {
          if ("aborted" in row && row.aborted) return;
          if (row.error) errors[row.id] = row.error;
          features.push(...row.features);
        }
        setVectorErrors(errors);
        setVectorData((current) => ({
          type: "FeatureCollection",
          features: [...features, ...(current?.features ?? []).filter((feature) => feature.properties?._layer === "scale-roads")],
        }));
        setVectorLoading([]);
      }).catch(() => {
        if (!controller.signal.aborted) setVectorErrors({ all: "Vector layers unavailable" });
        setVectorLoading([]);
      });
    }, 350);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [vectorOn, mapBounds, mapZoom, world]);

  useEffect(() => {
    if (world !== "earth" || !mapBounds || !vectorOn.includes("scale-roads")) {
      setRoadsNote("");
      return;
    }
    const bbox = `${mapBounds.west},${mapBounds.south},${mapBounds.east},${mapBounds.north}`;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      fetch(`/api/roads?bbox=${encodeURIComponent(bbox)}&zoom=${mapZoom.toFixed(2)}`, { signal: controller.signal })
        .then((res) => res.json())
        .then((data) => {
          if (controller.signal.aborted) return;
          setRoadsNote(`Available in Current View: ${(data.covering ?? []).join(" · ") || "none"} · Active: ${(data.active ?? []).join(" · ") || "none"}`);
          setVectorData((current) => ({
            type: "FeatureCollection",
            features: [...(current?.features ?? []).filter((feature) => feature.properties?._layer !== "scale-roads"), ...(data.features ?? [])],
          }));
        })
        .catch(() => {
          if (!controller.signal.aborted) setRoadsNote("Roads layer unavailable in this view.");
        });
    }, 350);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [vectorOn, mapBounds, mapZoom, world]);

  useEffect(() => {
    window.dispatchEvent(new Event("resize"));
  }, [guideMode, guideStepsOpen]);

  useEffect(() => {
    if (!mmeOn || mmeMaps.length) return;
    let cancelled = false;
    fetch("/api/mme-maps")
      .then((res) => res.json())
      .then((data) => {
        if (cancelled || !Array.isArray(data.maps)) return;
        setMmeMaps(data.maps);
        setMmePrivateIncluded(Boolean(data.privateIncluded));
      })
      .catch(() => {
        if (!cancelled) setMmeMaps([]);
      });
    return () => {
      cancelled = true;
    };
  }, [mmeOn, mmeMaps.length]);

  useEffect(() => {
    if (!droneOn || dronePoints) return;
    let cancelled = false;
    Promise.all([
      fetch("/data/airdata_flights_points_587.geojson").then((res) => res.json()),
      fetch("/data/airdata_flights_tracks_587.geojson").then((res) => res.json()),
    ]).then(([points, tracks]) => {
      if (cancelled) return;
      setDronePoints(points);
      setDroneTracks(tracks);
      const coords = (points.features ?? []).flatMap((feature: GeoJSON.Feature) => feature.geometry?.type === "Point" ? [feature.geometry.coordinates] : []);
      if (coords.length) {
        const lons = coords.map((coord: number[]) => coord[0]);
        const lats = coords.map((coord: number[]) => coord[1]);
        setFocus({ bounds: [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]], nonce: Date.now() });
      }
    }).catch(() => {
      if (!cancelled) setDroneOn(false);
    });
    return () => { cancelled = true; };
  }, [droneOn, dronePoints]);

  useEffect(() => {
    const studioOpen = guideMode === "studio" && guideStepsOpen;
    if (studioOpen && !studioSnapshot.current) {
      studioSnapshot.current = { basemap, droneOn, eventsOn, timelineOpen, nlcdEnabled, lidarOn, htmcOn, ohmOn, mmeOn, vectorOn };
      setBasemap("political");
      setTimelineOpen(false);
      setDroneOn(false);
      setEventsOn(false);
      setNlcdEnabled(false);
      setLidarOn(false);
      setHtmcOn(false);
      setOhmOn(false);
      setMmeOn(false);
      setVectorOn([]);
      return;
    }
    if (!studioOpen && studioSnapshot.current) {
      const snap = studioSnapshot.current;
      studioSnapshot.current = null;
      setBasemap(snap.basemap);
      setDroneOn(snap.droneOn);
      setEventsOn(snap.eventsOn);
      setTimelineOpen(snap.timelineOpen);
      setNlcdEnabled(snap.nlcdEnabled);
      setLidarOn(snap.lidarOn);
      setHtmcOn(snap.htmcOn);
      setOhmOn(snap.ohmOn);
      setMmeOn(snap.mmeOn);
      setVectorOn(snap.vectorOn);
    }
  }, [guideMode, guideStepsOpen]);

  useEffect(() => {
    if (guideMode !== "studio") return;
    const geo = studioMode === "choropleth" ? "states" : studioPayload.geography;
    const layer = geo === "countries" ? "natural-earth" : geo === "counties" ? "us-counties" : "us-states";
    const bbox = layer === "us-counties" && mapBounds ? `?bbox=${mapBounds.west},${mapBounds.south},${mapBounds.east},${mapBounds.north}` : "";
    fetch(`/api/vectors/${layer}${bbox}`)
      .then((res) => res.json())
      .then((data) => setStudioRegions({ type: "FeatureCollection", features: data.features ?? [] }))
      .catch(() => setStudioMessage("Could not load regions."));
  }, [guideMode, studioMode, studioPayload.geography, mapBounds]);

  useEffect(() => {
    refresh().catch(() => setError("Could not load archive pins."));
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => setViewer(data))
      .catch(() => setViewer({ signedIn: false }));
  }, []);

  useEffect(() => {
    const applyTips = () => {
      document.querySelectorAll("button, a, input, select").forEach((node) => {
        const el = node as HTMLElement;
        if (el.getAttribute("title")) return;
        const text = (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim();
        if (text) el.setAttribute("title", text);
      });
    };
    applyTips();
    const observer = new MutationObserver(applyTips);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (urlReady.current || !items.length) return;
    urlReady.current = true;
    const params = new URLSearchParams(window.location.search);
    const lat = Number(params.get("lat"));
    const lng = Number(params.get("lng"));
    const zoom = Number(params.get("z") || params.get("zoom"));
    if (Number.isFinite(lat) && Number.isFinite(lng) && Number.isFinite(zoom)) {
      setFocus({
        center: [lng, lat],
        zoom,
        pitch: Number(params.get("pitch") || 0),
        bearing: Number(params.get("bearing") || 0),
        nonce: Date.now(),
      });
    }
    const year = params.get("year");
    if (year?.includes("-")) {
      const [start, end] = year.split("-").map(Number);
      if (Number.isFinite(start) && Number.isFinite(end)) setFilters((prev) => ({ ...prev, yearStart: start, yearEnd: end }));
    }
    const item = params.get("item");
    if (item) {
      setSelectedId(item);
      setDrawerCollapsed(false);
    }
    const nextWorld = parseWorld(params.get("world"), "earth");
    if (nextWorld !== "earth") switchWorld(nextWorld);
    const layers = params.get("layers") || "";
    if (layers.includes("globe")) setGlobe(true);
    const htmc = layers.split(",").find((part) => part.startsWith("htmc:"));
    if (htmc) {
      setHtmcOn(true);
      setHtmcYear(Number(htmc.slice(5)) || 1960);
    }
    const ohm = layers.split(",").find((part) => part.startsWith("ohm:"));
    if (ohm) {
      setOhmOn(true);
      setOhmYear(Number(ohm.slice(4)) || 1935);
    }
    const lidar = layers.split(",").find((part) => part.startsWith("lidar:"));
    if (lidar) {
      const fn = lidar.slice(6);
      setLidarOn(true);
      if (fn === "Hillshade Gray" || fn === "Slope Map" || fn === "Hillshade Multidirectional") setLidarFunction(fn);
    }
    if (layers.includes("lidar-swipe")) setLidarSwipe(true);
  }, [items.length]);

  useEffect(() => {
    if (!urlReady.current || !mapView) return;
    const timer = window.setTimeout(() => {
      const next = exactAngleLink();
      const current = `${window.location.origin}${window.location.pathname}${window.location.search}`;
      if (next !== current) window.history.replaceState(null, "", next);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [mapView, filters.yearStart, filters.yearEnd, world, selectedId, htmcOn, htmcYear, ohmOn, ohmYear, iiifUrl, globe, terrain, lidarOn, lidarFunction, lidarSwipe]);

  useEffect(() => {
    if (!tour || !tourPlaying) return;
    const stop = tour.stops[tourStop];
    if (!stop) return;
    if (stop.world && stop.world !== "earth") switchWorld(stop.world, { center: stop.center, zoom: stop.zoom });
    else {
      if (world !== "earth") switchWorld("earth");
      setGlobe(true);
      setFocus({ center: stop.center, zoom: stop.zoom, pitch: stop.pitch, bearing: stop.bearing, nonce: Date.now() });
    }
    if (tour.id === "auto-supply") {
      setPass4Panel("supply");
      setSupplyIndex(Math.min(tourStop, 2));
    }
    const timer = window.setTimeout(() => {
      setTourStop((index) => {
        if (index >= tour.stops.length - 1) {
          setTourPlaying(false);
          return index;
        }
        return index + 1;
      });
    }, 4200);
    return () => window.clearTimeout(timer);
  }, [tour, tourStop, tourPlaying]);

  useEffect(() => {
    if (!songsMode) return;
    const songs = items.filter((item) => item.culture_kind === "song").sort((a, b) => (a.capture_year ?? 0) - (b.capture_year ?? 0));
    if (!songs.length) return;
    let index = 0;
    const play = () => {
      const song = songs[index];
      if (!song) {
        setSongsMode(false);
        return;
      }
      if (song.capture_year) setFilters((prev) => ({ ...prev, yearStart: 1826, yearEnd: Math.max(prev.yearEnd, song.capture_year ?? prev.yearEnd) }));
      setSelectedId(song.id);
      if (song.lat !== null && song.lon !== null) setFocus({ center: [song.lon, song.lat], zoom: 5.5, pitch: 30, nonce: Date.now() });
      index += 1;
    };
    play();
    const timer = window.setInterval(play, 8000);
    return () => window.clearInterval(timer);
  }, [songsMode, items]);

  useEffect(() => {
    void loadSaved();
  }, [viewer.signedIn]);

  useEffect(() => {
    if (!modal) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    fetch(`/api/items/${selectedId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.item) {
          setDetail(data);
          return;
        }
        const local = items.find((item) => item.id === selectedId);
        setDetail(local ? { item: local, verifications: [] } : null);
      })
      .catch(() => {
        const local = items.find((item) => item.id === selectedId);
        setDetail(local ? { item: local, verifications: [] } : null);
      });
  }, [selectedId, items]);

  useEffect(() => {
    const item = detail?.item;
    if (!item?.youtube_id && !item?.spotify_url) return;
    setNowPlaying({
      videoId: item.youtube_id,
      start: item.youtube_start ?? 0,
      title: item.title,
      spotifyUrl: spotifyEmbed(item.spotify_url),
      cues: item.place_cues,
    });
  }, [detail]);

  const visible = useMemo(() => {
    return items.filter((item) => {
      if ((item.world || "earth") !== world) return false;
      if (guideMode === "songs" && item.culture_kind !== "song") return false;
      if (guideMode === "stories" && !(isSubstackStory(item) || isArticleStory(item) || ((item.media_type === "story" || item.culture_kind === "story") && !isBookItem(item)))) return false;
      if (guideMode === "explore") {
        const scan = Boolean(item.matterport_url);
        if (!["photo", "film_clip", "film_still"].includes(item.media_type) && !scan) return false;
        if (item.media_type === "story" || item.culture_kind === "story" || item.culture_kind === "novel") return false;
        if (exploreCategory && item.category !== exploreCategory) return false;
        if (exploreMediaTab === "photo" && item.media_type !== "photo") return false;
        if (exploreMediaTab === "film" && item.media_type !== "film_clip" && item.media_type !== "film_still") return false;
        if (exploreMediaTab === "scan" && !scan) return false;
      }
      if (filters.sources.length) return sourceEnabled(item, filters.sources);
      if (
        item.capture_year !== null &&
        (item.capture_year < filters.yearStart || item.capture_year > filters.yearEnd)
      ) {
        return false;
      }
      if (filters.tags.length && !filters.tags.some((tag) => item.subject_tags.includes(tag))) return false;
      if (filters.media.length && !filters.media.includes(item.media_type)) return false;
      if (filters.alteration.length && !filters.alteration.includes(item.alteration_flag)) return false;
      if (filters.status.length && !filters.status.includes(item.verification_status)) return false;
      if (filters.categories.length && (!item.category || !filters.categories.includes(item.category))) return false;
      if (filters.contributor && item.contributor_name !== filters.contributor) return false;
      if (filters.collection && item.collection_name !== filters.collection) return false;
      if (filterByView && mapBounds && !pinInBounds(item, mapBounds) && !storyInBounds(item, mapBounds)) return false;
      return true;
    });
  }, [items, filters, filterByView, mapBounds, world, guideMode, exploreCategory, exploreMediaTab]);

  const hiddenByYear = useMemo(() => {
    if (filters.yearStart <= 1826 && filters.yearEnd >= NOW) return { total: 0, newer: 0 };
    const hidden = items.filter((item) => {
      if ((item.world || "earth") !== world) return false;
      if (item.capture_year === null) return false;
      if (item.capture_year >= filters.yearStart && item.capture_year <= filters.yearEnd) return false;
      if (world !== "earth") return item.lat !== null && item.lon !== null;
      return !mapBounds || pinInBounds(item, mapBounds);
    });
    return { total: hidden.length, newer: hidden.filter((item) => (item.capture_year ?? 0) > filters.yearEnd).length };
  }, [items, mapBounds, world, filters.yearStart, filters.yearEnd]);

  const inViewItems = useMemo(
    () => items.filter((item) => {
      if ((item.world || "earth") !== world) return false;
      if (item.capture_year !== null && (item.capture_year < filters.yearStart || item.capture_year > filters.yearEnd)) return false;
      if (world !== "earth") return item.lat !== null && item.lon !== null;
      return !mapBounds || pinInBounds(item, mapBounds);
    }),
    [items, mapBounds, world, filters.yearStart, filters.yearEnd],
  );

  function toggle(list: string[], value: string) {
    return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
  }

  function toggleStorySource(source: "substack" | "articles" | "books") {
    const turningOn = !filters.sources.includes(source);
    setFilters((current) => ({ ...current, sources: toggle(current.sources, source) }));
    if (!turningOn) return;
    setWorld("earth");
    setFilterByView(false);
    setFiltersOpen(true);
    setFiltersCollapsed(false);
    const pins = items.filter((item) => source === "substack" ? isSubstackStory(item) : source === "books" ? isBookItem(item) : isArticleStory(item));
    const located = pins.filter((item) => item.lat !== null && item.lon !== null);
    if (!located.length) return;
    const lons = located.map((item) => item.lon as number);
    const lats = located.map((item) => item.lat as number);
    setFocus({
      bounds: [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]],
      nonce: Date.now(),
    });
  }

  async function openContributors() {
    const res = await fetch("/api/contributors");
    const data = (await res.json()) as { contributors: ContributorRoll[] };
    setContributors(data.contributors ?? []);
    const maps = await fetch("/api/maps").then((r) => r.json()).catch(() => ({ maps: [] }));
    setContributorMaps(maps.maps ?? []);
    setModal("contributors");
  }

  async function submitSingle(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!form.attested) {
      setError("Check the legal rights affirmation before submitting.");
      revealModalStatus();
      return;
    }
    const body = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      if (key === "tags" || key === "attested") return;
      body.set(key, String(value));
    });
    form.tags.forEach((tag) => body.append("subject_tags", tag));
    body.set("rights_attestation", "true");
    if (imageFile) body.set("image", imageFile);
    if (videoFile) body.set("video", videoFile);
    const keptPlaces = scanPlaces.filter((place) => place.keep).map(({ name, lat, lng, snippet }) => ({ name, lat, lng, snippet }));
    if (keptPlaces.length) body.set("related_places", JSON.stringify(keptPlaces));
    const res = await fetch("/api/contribute", { method: "POST", body });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Submission failed");
      revealModalStatus();
      return;
    }
    setMessage("Saved to the moderation queue. It will appear on the public map after approval.");
    revealModalStatus();
    setForm(emptyContribute);
    setImageFile(null);
    setVideoFile(null);
    setScanPlaces([]);
    setFileInputKey((value) => value + 1);
    setPlacing(false);
    setDrawingRoute(false);
  }

  async function submitBatch(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!form.attested) {
      setError("Check the legal rights affirmation before submitting.");
      revealModalStatus();
      return;
    }
    if (!geoFile) {
      setError("Attach a GeoJSON FeatureCollection.");
      revealModalStatus();
      return;
    }
    const body = new FormData();
    body.set("geojson", geoFile);
    body.set("license", form.license);
    body.set("contributor_name", form.contributor_name);
    body.set("contributor_handle", form.contributor_handle);
    body.set("collection_name", form.collection_name);
    body.set("rights_attestation", "true");
    if (stillFiles) Array.from(stillFiles).forEach((file) => body.append("stills", file));
    const res = await fetch("/api/contribute/batch", { method: "POST", body });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Batch submission failed");
      revealModalStatus();
      return;
    }
    setMessage(`${data.count} pins saved to the moderation queue.`);
    revealModalStatus();
    setGeoFile(null);
    setStillFiles(null);
    setFileInputKey((value) => value + 1);
  }

  async function sendVerification(action: "confirm" | "adjust" | "dispute") {
    if (!selectedId) return;
    const res = await fetch(`/api/items/${selectedId}/verifications`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action,
        note: verifyNote,
        suggested_lat: suggestLat,
        suggested_lon: suggestLon,
        suggested_heading_deg: suggestHeading,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not save verification");
      return;
    }
    setVerifyNote("");
    const refreshed = await fetch(`/api/items/${selectedId}`).then((r) => r.json());
    setDetail(refreshed);
  }

  async function sendTakedown() {
    if (!selectedId) return;
    const res = await fetch("/api/takedown", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ media_item_id: selectedId, note: takedownNote }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not log takedown");
      return;
    }
    setTakedownNote("");
    setMessage("Takedown report logged for admin review.");
  }

  function switchWorld(next: WorldId, camera?: { center: [number, number]; zoom: number }) {
    setWorld(next);
    setSelectedId(null);
    setMoreWorldsOpen(false);
    setFilters((current) => ({ ...current, collection: null }));
    setTerrain(false);
    setBuildings(false);
    setNlcdEnabled(false);
    setOrtho("none");
    if (next === "earth") {
      setGlobe(false);
    } else {
      setGlobe(true);
    }
    const view = camera ?? WORLD_CAMERAS[next];
    setFocus({ center: view.center, zoom: view.zoom, nonce: Date.now() });
    const params = new URLSearchParams(window.location.search);
    if (next === "earth") params.delete("world");
    else params.set("world", next);
    const query = params.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }

  function enterCleanMap() {
    cleanSnapshot.current = {
      toolbarCollapsed,
      filtersOpen,
      filtersCollapsed,
      timelineOpen,
      nlcdCollapsed,
      legendCollapsed,
      drawerCollapsed,
      savedOpen,
      layersOpen,
      menuOpen,
      pass4Panel,
    };
    setCleanMap(true);
    setToolbarCollapsed(true);
    setFiltersOpen(false);
    setFiltersCollapsed(true);
    setTimelineOpen(false);
    setNlcdCollapsed(true);
    setLegendCollapsed(true);
    setDrawerCollapsed(true);
    setSavedOpen(false);
    setLayersOpen(false);
    setMenuOpen(false);
    setMoreWorldsOpen(false);
    setLinkedPlace(null);
    setMeasureOn(false);
    setModal(null);
    setPass4Panel(null);
    setTour(null);
    setTourPlaying(false);
    setShareOpen(false);
    setPrintOpen(false);
  }

  function closeGuideToMap() {
    if (guideMode === "worlds" && world !== "earth") switchWorld("earth");
    setGuideMode(null);
    setGuideStepsOpen(false);
    setGuidePreview(null);
    setGuideOpen(!hideGuide);
    setStudyOpen(!phone);
    setFunOpen(!phone);
    setFiltersOpen(false);
    setFiltersCollapsed(true);
    setTimelineOpen(false);
    setPass4Panel(null);
    setEventsOpen(false);
    setEventsOn(false);
    setShowRouteLines(false);
    setSelectedId(null);
    setVectorPopup(null);
    setPlacing(false);
    setMeasureOn(false);
    setLidarOn(false);
    setHtmcOn(false);
    setOhmOn(false);
    setNlcdEnabled(false);
    setMoreWorldsOpen(false);
  }

  function openOrToggleGuideCard(id: GuideMode) {
    if (guideMode === id) {
      closeGuideToMap();
      return;
    }
    setGuideMode(id);
    setGuideOpen(false);
    setStudyOpen(!phone);
    setFunOpen(!phone);
    setGuideStepsOpen(true);
    setGuidePreview(null);
    setUploadStep(1);
    if (id === "explore") { setFiltersOpen(false); setTimelineOpen(true); }
    if (id === "songs") { setGuideOpen(false); setShowRouteLines(false); }
    if (id === "upload") setPlacing(false);
    if (id === "gis") setPass4Panel("maps");
    if (id === "worlds") setMoreWorldsOpen(false);
    if (id === "studio") setPlacing(true);
    if (id === "events") { setEventsOn(true); setEventsOpen(true); setMenuOpen(false); }
    else setEventsOpen(false);
    if (id !== "gis") setPass4Panel(null);
    flyGuideCamera(id);
  }

  function guideCameraPadding(id: GuideMode) {
    if (phone) return { top: 250, bottom: 300, left: 28, right: 28 };
    if (id === "songs") return { top: 160, bottom: 110, left: 48, right: 580 };
    if (GUIDE_CARDS.find((card) => card.id === id)?.path === "fun") return { top: 160, bottom: 110, left: 48, right: 420 };
    return { top: 160, bottom: 110, left: 380, right: 56 };
  }

  function fitGuideBounds(points: { lat: number; lon: number }[], padding: { top: number; bottom: number; left: number; right: number }, maxZoom: number) {
    if (!points.length) return false;
    const lons = points.map((point) => point.lon);
    const lats = points.map((point) => point.lat);
    setFocus({
      bounds: [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]],
      padding,
      maxZoom,
      nonce: Date.now(),
    });
    return true;
  }

  function flyGuideCamera(id: GuideMode) {
    const padding = guideCameraPadding(id);
    if (id === "worlds") {
      switchWorld("moon");
      setFocus({ center: WORLD_CAMERAS.moon.center, zoom: WORLD_CAMERAS.moon.zoom, padding, nonce: Date.now() });
      return;
    }
    if (world !== "earth") switchWorld("earth");
    if (id === "explore") {
      setFocus({ center: WORLD_CAMERAS.earth.center, zoom: WORLD_CAMERAS.earth.zoom, padding, nonce: Date.now() });
      return;
    }
    if (id === "gis") {
      setFocus({ bounds: [[-125, 24.4], [-66.9, 49.4]], padding, maxZoom: 4.2, nonce: Date.now() });
      return;
    }
    if (id === "upload") {
      setFocus({ center: [-105.78, 32.92], zoom: 8.6, padding, nonce: Date.now() });
      return;
    }
    if (id === "studio") {
      setFocus({ bounds: [[-140, 18], [-52, 58]], padding, maxZoom: 3.8, nonce: Date.now() });
      return;
    }
    if (id === "songs") {
      const songs = items.filter((item) => item.culture_kind === "song" && item.lat !== null && item.lon !== null).map((item) => ({ lat: item.lat as number, lon: item.lon as number }));
      if (fitGuideBounds(songs, padding, 4.4)) return;
      setFocus({ bounds: [[-125, 24.4], [-66.9, 49.4]], padding, maxZoom: 4.2, nonce: Date.now() });
      return;
    }
    if (id === "stories") {
      const stories = items.filter((item) => (item.media_type === "story" || item.culture_kind === "story" || item.culture_kind === "novel") && item.lat !== null && item.lon !== null).map((item) => ({ lat: item.lat as number, lon: item.lon as number }));
      if (fitGuideBounds(stories, padding, 4.8)) return;
      setFocus({ center: [-80.588, 41.056], zoom: 5.2, padding, nonce: Date.now() });
      return;
    }
    if (id === "events") {
      setFocus({ center: [-105.742, 32.957], zoom: 11.2, padding, nonce: Date.now() });
    }
  }

  function exitCleanMap() {
    const snap = cleanSnapshot.current;
    setCleanMap(false);
    if (!snap) return;
    setToolbarCollapsed(snap.toolbarCollapsed);
    setFiltersOpen(snap.filtersOpen);
    setFiltersCollapsed(snap.filtersCollapsed);
    setTimelineOpen(snap.timelineOpen);
    setNlcdCollapsed(snap.nlcdCollapsed);
    setLegendCollapsed(snap.legendCollapsed);
    setDrawerCollapsed(snap.drawerCollapsed);
    setSavedOpen(snap.savedOpen);
    setLayersOpen(snap.layersOpen);
    setMenuOpen(snap.menuOpen);
    setPass4Panel(snap.pass4Panel);
  }

  function jumpToSummitCollection() {
    const summit = items.filter(
      (item) => item.collection_name === SUMMIT_COLLECTION_NAME && item.lat !== null && item.lon !== null,
    );
    setWorld("earth");
    setGlobe(false);
    setBasemap("esri-imagery");
    setSelectedId(null);
    setFiltersOpen(false);
    setMenuOpen(false);
    setLayersOpen(false);
    setFilters({
      yearStart: 1826,
      yearEnd: NOW,
      tags: [],
      media: [],
      alteration: [],
      status: [],
      categories: [],
      contributor: null,
      collection: SUMMIT_COLLECTION_NAME,
      sources: [],
    });
    if (!summit.length) return;
    const lons = summit.map((item) => item.lon as number);
    const lats = summit.map((item) => item.lat as number);
    setFocus({
      bounds: [
        [Math.min(...lons), Math.min(...lats)],
        [Math.max(...lons), Math.max(...lats)],
      ],
      nonce: Date.now(),
    });
  }

  function chooseOrtho(next: OrthoLayer) {
    setOrtho(next);
    const views: Record<Exclude<OrthoLayer, "none">, { center: [number, number]; zoom: number }> = {
      swiss: { center: [8.23, 46.82], zoom: 8.4 },
      france: { center: [2.35, 46.6], zoom: 6.4 },
      netherlands: { center: [5.3, 52.2], zoom: 8.2 },
      spain: { center: [-3.7, 40.3], zoom: 6.6 },
      japan: { center: [138.2, 36.2], zoom: 6.2 },
      gibs: { center: [10, 24], zoom: 2.2 },
    };
    if (next !== "none") {
      setGlobe(false);
      setFocus({ ...views[next], nonce: Date.now() });
    }
  }

  function zoomToSelected() {
    if (!selected || selected.lat === null || selected.lon === null) return;
    setGlobe(false);
    setFocus({
      center: [selected.lon, selected.lat],
      zoom: 18,
      nonce: Date.now(),
    });
  }

  function compareLinks(item: MediaItem) {
    if (item.lat === null || item.lon === null) return null;
    const heading = item.camera_heading_deg;
    const street =
      item.street_view_url ||
      (heading === null
        ? `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${item.lat},${item.lon}`
        : `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${item.lat},${item.lon}&heading=${heading}`);
    const sat = `https://www.google.com/maps/@${item.lat},${item.lon},18z/data=!3m1!1e3`;
    const earth =
      heading === null
        ? `https://earth.google.com/web/search/${item.lat},${item.lon}`
        : `https://earth.google.com/web/@${item.lat},${item.lon},800a,1200d,35y,${heading}h,0t,0r`;
    return { street, sat, earth };
  }

  const droneFlights = useMemo(() => {
    return (dronePoints?.features ?? []).flatMap((feature) => {
      const flight = flightFromProps((feature.properties ?? {}) as Record<string, unknown>);
      return flight ? [flight] : [];
    });
  }, [dronePoints]);
  const droneOptions = useMemo(() => ({
    regions: uniqueSorted(droneFlights.map((flight) => flight.region)),
    years: uniqueSorted(droneFlights.map((flight) => String(flight.year))),
    drones: uniqueSorted(droneFlights.map((flight) => flight.drone)),
  }), [droneFlights]);
  const visibleDroneIds = useMemo(() => {
    return new Set(droneFlights.filter((flight) => flightMatches(flight, droneFilters, filters.yearStart, filters.yearEnd)).map((flight) => flight.id));
  }, [droneFlights, droneFilters, filters.yearStart, filters.yearEnd]);
  const filteredDronePoints = useMemo<GeoJSON.FeatureCollection | null>(() => {
    if (!dronePoints) return null;
    return { type: "FeatureCollection", features: dronePoints.features.filter((feature) => visibleDroneIds.has(String(feature.properties?.id ?? ""))) };
  }, [dronePoints, visibleDroneIds]);
  const filteredDroneTracks = useMemo<GeoJSON.FeatureCollection | null>(() => {
    if (!droneTracks) return null;
    return { type: "FeatureCollection", features: droneTracks.features.filter((feature) => visibleDroneIds.has(String(feature.properties?.id ?? ""))) };
  }, [droneTracks, visibleDroneIds]);
  const selectedDrone = droneFlights.find((flight) => flight.id === droneSelectedId) ?? null;
  const visibleMmeMaps = useMemo(() => mmeMaps.filter((map) => mmeGates[map.review_gate]), [mmeMaps, mmeGates]);
  const mmeFootprints = useMemo<GeoJSON.FeatureCollection | null>(() => {
    if (!mmeOn) return null;
    const features: GeoJSON.Feature[] = [];
    for (const map of visibleMmeMaps) {
      if (!map.bbox_wsen || !map.center) continue;
      const [west, south, east, north] = map.bbox_wsen;
      features.push({
        type: "Feature",
        properties: { id: map.map_id, kind: "footprint", title: map.title },
        geometry: { type: "Polygon", coordinates: [[[west, south], [east, south], [east, north], [west, north], [west, south]]] },
      });
      features.push({
        type: "Feature",
        properties: { id: map.map_id, kind: "pin", title: map.title },
        geometry: { type: "Point", coordinates: [map.center[1], map.center[0]] },
      });
    }
    return { type: "FeatureCollection", features };
  }, [mmeOn, visibleMmeMaps]);
  const selectedMme = mmeMaps.find((map) => map.map_id === mmeSelectedId) ?? null;
  const mmeOverlay = selectedMme?.bbox_wsen && mmeGates[selectedMme.review_gate] ? {
    bucket: selectedMme.tile_bucket,
    demBucket: selectedMme.dem_bucket || selectedMme.tile_bucket,
    mapId: selectedMme.map_id,
    minzoom: selectedMme.min_zoom ?? 12,
    maxzoom: Math.min(selectedMme.max_zoom ?? 22, 22),
    opacity: mmeOpacity,
    bounds: selectedMme.bbox_wsen,
    showRgb: mmeDemMode !== "dem" || !selectedMme.has_dem,
    showDem: Boolean(selectedMme.has_dem && mmeDemMode !== "rgb"),
    demMinzoom: selectedMme.dem_min_zoom ?? 12,
    demMaxzoom: Math.min(selectedMme.dem_max_native_zoom ?? selectedMme.dem_max_zoom ?? 20, 22),
    demOpacity: mmeDemOpacity,
  } : null;

  function selectMme(map: MmeMap) {
    setMmeOn(true);
    setMmeSelectedId(map.map_id);
    setMmeGates((current) => ({ ...current, [map.review_gate]: true }));
    if (!map.bbox_wsen) return;
    const [west, south, east, north] = map.bbox_wsen;
    setFocus({ bounds: [[west, south], [east, north]], nonce: Date.now() });
  }

  function zoomToDrone(id: string) {
    const track = droneTracks?.features.find((feature) => feature.properties?.id === id);
    const point = dronePoints?.features.find((feature) => feature.properties?.id === id);
    const coords = track?.geometry && track.geometry.type === "LineString"
      ? track.geometry.coordinates
      : point?.geometry && point.geometry.type === "Point"
        ? [point.geometry.coordinates]
        : [];
    if (!coords.length) return;
    const lons = coords.map((coord) => Number(coord[0]));
    const lats = coords.map((coord) => Number(coord[1]));
    setFocus({
      bounds: [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]],
      nonce: Date.now(),
    });
  }

  function zoomToDroneSelection() {
    const coords: number[][] = [];
    for (const feature of filteredDroneTracks?.features ?? []) {
      if (feature.geometry?.type === "LineString") coords.push(...feature.geometry.coordinates);
    }
    if (!coords.length) {
      for (const feature of filteredDronePoints?.features ?? []) {
        if (feature.geometry?.type === "Point") coords.push(feature.geometry.coordinates);
      }
    }
    if (!coords.length) return;
    const lons = coords.map((coord) => Number(coord[0]));
    const lats = coords.map((coord) => Number(coord[1]));
    setFocus({
      bounds: [[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]],
      padding: 60,
      maxZoom: 13,
      nonce: Date.now(),
    });
  }

  const timelineTicks = useMemo(() => {
    const minYear = 1826;
    const maxYear = NOW;
    const span = Math.max(1, maxYear - minYear);
    const ticks: { year: number; major: boolean; left: string }[] = [];
    const firstDecade = Math.ceil(minYear / 10) * 10;
    for (let year = firstDecade; year <= maxYear; year += 5) {
      const major = year % 25 === 0 && year >= 1850 && year <= maxYear;
      const minor = year % 10 === 0;
      if (!major && !minor) continue;
      const t = (year - minYear) / span;
      ticks.push({ year, major, left: `calc(8px + ${t} * (100% - 16px))` });
    }
    return ticks;
  }, []);
  const droneFilterKey = `${droneFilters.region}|${droneFilters.year}|${droneFilters.drone}|${filters.yearStart}|${filters.yearEnd}|${filteredDronePoints?.features.length ?? 0}`;
  const droneFitReady = useRef(false);
  useEffect(() => {
    if (!droneOn || !filteredDronePoints) {
      droneFitReady.current = false;
      return;
    }
    if (!droneFitReady.current) {
      droneFitReady.current = true;
      return;
    }
    zoomToDroneSelection();
    // Fit only when the drone filter result changes, not on every render of the bounds helper.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [droneOn, droneFilterKey, filteredDronePoints]);

  const selected = detail?.item;
  const links = selected ? compareLinks(selected) : null;
  const relatedPlaces = songPins.length
    ? songPins
    : selected?.related_places?.length
      ? selected.related_places
      : scanPlaces.filter((place) => place.keep);
  const storyStops = useMemo(() => {
    if (!showRouteLines && !(selected?.related_places.length)) return [];
    const seen = new Set<string>();
    const stops: RelatedPlace[] = [];
    const source = showRouteLines ? items : selected ? [selected] : [];
    for (const item of source) {
      if ((item.world || "earth") !== world) continue;
      if (item.capture_year !== null && (item.capture_year < filters.yearStart || item.capture_year > filters.yearEnd)) continue;
      for (const place of item.related_places) {
        const key = `${place.name}|${place.lat}|${place.lng}`;
        if (seen.has(key)) continue;
        seen.add(key);
        stops.push(place);
      }
    }
    return stops;
  }, [items, world, filters.yearStart, filters.yearEnd, showRouteLines, selected]);
  const studioPaint = useMemo(() => {
    if (guideMode !== "studio") return {};
    if (studioMode === "regions") return studioPayload.painted;
    if (studioMode !== "choropleth") return {};
    const rows = stateStats as { usps: string; population: number; density: number; medianAge: number; nationalParks: number }[];
    const valueOf = (row: (typeof rows)[number]) => studioPayload.preset === "density" ? row.density : studioPayload.preset === "medianAge" ? row.medianAge : studioPayload.preset === "parks" ? row.nationalParks : row.population;
    const values = rows.map(valueOf);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const paint: Record<string, string> = {};
    for (const row of rows) {
      const t = (valueOf(row) - min) / (max - min || 1);
      const channel = Math.round(246 - t * 140);
      paint[row.usps] = `rgb(${141 + Math.round(t * 40)}, ${channel}, ${40 + Math.round((1 - t) * 80)})`;
    }
    return paint;
  }, [guideMode, studioMode, studioPayload.painted, studioPayload.preset]);
  const supplyItems = useMemo(
    () => items.filter((item) => item.culture_kind === "supply").sort((a, b) => (a.capture_year ?? 0) - (b.capture_year ?? 0)),
    [items],
  );
  function openSupplyChain() {
    setPass4Panel("supply");
    setGlobe(true);
    setSupplyIndex(0);
    const item = supplyItems[0];
    if (item?.lat != null && item.lon != null) {
      setFocus({ center: [item.lon, item.lat], zoom: 4.2, pitch: 30, nonce: Date.now() });
    }
  }
  const activeSupply: SupplyChain | null = pass4Panel === "supply" ? supplyItems[supplyIndex]?.supply ?? null : null;
  const linkedStories = linkedPlace
    ? items.filter((item) => item.related_places.some((place) => place.name === linkedPlace.name && Math.abs(place.lat - linkedPlace.lat) < 0.02 && Math.abs(place.lng - linkedPlace.lng) < 0.02))
    : [];

  async function loadSaved() {
    if (viewer.signedIn) {
      const res = await fetch("/api/bookmarks");
      const data = await res.json();
      setSavedItems(data.items ?? []);
      setSavedViews((data.views ?? []).map((row: { id: string; label: string | null; view_json: unknown }) => ({
        id: row.id,
        label: row.label,
        view_json: typeof row.view_json === "string" ? JSON.parse(row.view_json) : (row.view_json ?? {}),
      })));
      return;
    }
    setSavedItems(JSON.parse(localStorage.getItem("hea-bookmarks-items") || "[]"));
    setSavedViews(JSON.parse(localStorage.getItem("hea-bookmarks-views") || "[]"));
  }

  async function toggleItemBookmark(item: MediaItem) {
    const existing = savedItems.find((row) => row.item_id === item.id);
    if (viewer.signedIn) {
      if (existing) await fetch(`/api/bookmarks?id=${existing.id}`, { method: "DELETE" });
      else await fetch("/api/bookmarks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "item", item_id: item.id, label: item.title }) });
      await loadSaved();
      return;
    }
    const next = existing ? savedItems.filter((row) => row.id !== existing.id) : [...savedItems, { id: `local-${item.id}`, item_id: item.id, label: item.title }];
    localStorage.setItem("hea-bookmarks-items", JSON.stringify(next));
    setSavedItems(next);
  }

  function exactAngleLink() {
    const params = new URLSearchParams();
    if (mapView) {
      params.set("lat", mapView.lat.toFixed(5));
      params.set("lng", mapView.lng.toFixed(5));
      params.set("z", mapView.zoom.toFixed(2));
      params.set("pitch", mapView.pitch.toFixed(1));
      params.set("bearing", mapView.bearing.toFixed(1));
    }
    params.set("year", `${filters.yearStart}-${filters.yearEnd}`);
    if (world !== "earth") params.set("world", world);
    if (selectedId) params.set("item", selectedId);
    const layers = [
      htmcOn ? `htmc:${htmcYear}` : "",
      ohmOn ? `ohm:${ohmYear}` : "",
      iiifUrl ? "iiif" : "",
      globe ? "globe" : "",
      terrain ? "terrain" : "",
      lidarOn ? `lidar:${lidarFunction}` : "",
      lidarSwipe ? "lidar-swipe" : "",
    ].filter(Boolean);
    if (layers.length) params.set("layers", layers.join(","));
    return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
  }

  function currentShareView() {
    return {
      lat: mapView?.lat ?? 24,
      lng: mapView?.lng ?? 10,
      zoom: mapView?.zoom ?? mapZoom,
      pitch: mapView?.pitch ?? 0,
      bearing: mapView?.bearing ?? 0,
      basemap,
      year_range: [filters.yearStart, filters.yearEnd],
      active_layers: { ortho, buildings, terrain, nlcd: nlcdEnabled, globe },
    };
  }

  function shareLinkFor(view: Record<string, unknown>) {
    const params = new URLSearchParams({
      lat: String(view.lat ?? ""),
      lng: String(view.lng ?? ""),
      zoom: String(view.zoom ?? ""),
      pitch: String(view.pitch ?? 0),
      bearing: String(view.bearing ?? 0),
      basemap: String(view.basemap ?? basemap),
    });
    return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
  }

  async function saveCurrentView() {
    const view = currentShareView();
    const label = `View ${Number(view.lat).toFixed(2)}, ${Number(view.lng).toFixed(2)} z${Number(view.zoom).toFixed(1)}`;
    if (viewer.signedIn) {
      await fetch("/api/bookmarks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "view", label, view }) });
      await loadSaved();
      return;
    }
    const next = [...savedViews, { id: `local-view-${Date.now()}`, label, view_json: view }];
    localStorage.setItem("hea-bookmarks-views", JSON.stringify(next));
    setSavedViews(next);
  }

  function restoreView(view: Record<string, unknown>) {
    const lat = Number(view.lat);
    const lng = Number(view.lng);
    const zoom = Number(view.zoom);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(zoom)) return;
    const nextBasemap = view.basemap;
    if (nextBasemap === "esri-imagery" || nextBasemap === "us-aerial" || nextBasemap === "usgs-imagery-topo" || nextBasemap === "usgs-topo" || nextBasemap === "satellite" || nextBasemap === "osm") {
      setBasemap(nextBasemap);
    }
    const layers = view.active_layers as Record<string, unknown> | undefined;
    if (layers) {
      setBuildings(Boolean(layers.buildings));
      setTerrain(Boolean(layers.terrain));
      setNlcdEnabled(Boolean(layers.nlcd));
      setGlobe(Boolean(layers.globe));
      if (layers.ortho === "swiss" || layers.ortho === "france" || layers.ortho === "netherlands" || layers.ortho === "spain" || layers.ortho === "japan" || layers.ortho === "gibs" || layers.ortho === "none") {
        setOrtho(layers.ortho);
      }
    }
    if (Array.isArray(view.year_range) && view.year_range.length === 2) {
      const years = view.year_range as unknown[];
      setFilters((prev) => ({ ...prev, yearStart: Number(years[0]), yearEnd: Number(years[1]) }));
    }
    setFocus({
      center: [lng, lat],
      zoom,
      pitch: Number(view.pitch ?? 0),
      bearing: Number(view.bearing ?? 0),
      nonce: Date.now(),
    });
  }

  async function scanStoryLocations() {
    setScanBusy(true);
    setError("");
    try {
      const res = await fetch("/api/geoparse", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: form.excerpt || form.provenance, url: form.source_url }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not scan locations");
        return;
      }
      const places = parseRelatedPlaces(data.places).map((place) => ({ ...place, keep: true }));
      setScanPlaces(places);
      if (data.excerpt && !form.excerpt) setForm((prev) => ({ ...prev, excerpt: String(data.excerpt) }));
    } finally {
      setScanBusy(false);
    }
  }

  const showArchiveLegend = !cleanMap && (!guideMode || guideMode === "explore" || guideMode === "gis" || guideMode === "all");
  const dockSide = guideStepsOpen && guideMode && guideMode !== "all"
    ? (GUIDE_CARDS.find((card) => card.id === guideMode)?.path === "fun" ? "dock-right" : "dock-left")
    : "";

  return (
    <div className={`app-shell ${dockSide} ${guideMode === "songs" && guideStepsOpen ? "listening" : ""} ${guideMode === "songs" && guideStepsOpen && listeningMapOpen ? "listening-map-open" : ""} ${songPhoneView.open ? "song-phone-open" : ""} ${songPhoneView.open && songPhoneView.zone === "map" ? "song-phone-map" : ""} ${guideMode ? `mode-${guideMode}` : "mode-home"} ${guideMode === "all" || guideMode === "gis" ? "gis-open" : ""} ${guideMode === "all" ? "tools-all" : ""} ${guideOpen ? "guide-open guide-launcher" : ""} ${guideStepsOpen && guideMode && guideMode !== "all" ? "cascade-open" : ""} ${guidePreview ? "cascade-preview" : ""} ${guideMode === "events" ? "cascade-events" : ""} ${selected && !drawerCollapsed ? "drawer-open" : ""} ${filtersOpen ? "filters-open" : ""} ${phone ? "is-phone" : ""} ${phone ? `phone-step-${guidePreview ? 3 : guideStepsOpen && guideMode && guideMode !== "all" ? 2 : 0}` : ""} ${timelineOpen ? "timeline-open" : ""} ${layersOpen ? "layers-open" : ""} ${menuOpen ? "menu-open" : ""} ${pass4Panel === "maps" ? "maps-open" : ""} ${measureOn ? "measuring" : ""} ${nlcdAvailable && !phone && !nlcdCollapsed && world === "earth" ? "nlcd-open" : ""} ${cleanMap ? "clean-map" : ""} ${world !== "earth" ? "is-planetary" : ""} ${toolbarCollapsed ? "tools-hidden" : ""}`}>
      {drawingRoute && (
        <div className="route-draw-banner">
          <span>Click the map to add route points</span>
          <button type="button" className="primary" onClick={() => { setDrawingRoute(false); setModal("contribute"); }}>Done drawing</button>
        </div>
      )}

      {uploadBanner && <div className="upload-banner" role="status">{uploadBanner}</div>}
      {guideMode === "songs" && guideStepsOpen && songMapCaption && !artistPopupId && (
        <div className="song-map-caption">{songMapCaption}</div>
      )}
      {guideMode === "songs" && guideStepsOpen && atlasPins.some((pin) => pin.genre) && (
        <div className="genre-legend" aria-label="Music genre colors">
          {(madeYouMode === "movies" ? Object.keys(FILM_GENRE_COLORS) : madeYouMode === "books" ? Object.keys(LITERARY_GENRE_COLORS) : MUSIC_GENRES).filter((genre) => atlasPins.some((pin) => pin.genre === genre)).map((genre) => (
            <span key={genre}><i style={{ background: madeYouMode === "movies" ? FILM_GENRE_COLORS[genre as keyof typeof FILM_GENRE_COLORS] : madeYouMode === "books" ? LITERARY_GENRE_COLORS[genre as keyof typeof LITERARY_GENRE_COLORS] : GENRE_COLORS[genre as keyof typeof GENRE_COLORS] }} />{genre}</span>
          ))}
        </div>
      )}
      {guideMode === "songs" && guideStepsOpen && artistPopupId && (() => {
        const artist = atlasPins.find((pin) => pin.id === artistPopupId);
        const catalog = artistPopupId;
        return <ArtistBirthplacePopup artistId={catalog} fallback={artist ?? null} archiveSongs={items.filter((item) => item.culture_kind === "song")} onClose={() => { setArtistPopupId(null); setArtistFilterId(null); }} onPlay={(id) => setPlayAtlasId(id)} />;
      })()}
      <a className="ltk-map-badge" href="https://www.ltkgisconsulting.com/" target="_blank" rel="noopener noreferrer" title="LTK GIS Consulting LLC">
        <img src="/images/ltk-logo.svg" alt="LTK GIS Consulting LLC" />
      </a>
      <MapView
        key={world}
        initialCenter={WORLD_CAMERAS[world].center}
        initialZoom={WORLD_CAMERAS[world].zoom}
        items={guideMode === "studio" && guideStepsOpen ? [] : visible}
        localGeojson={localGeojson}
        globe={world === "earth" ? globe : true}
        terrain={world === "earth" ? terrain : false}
        basemap={basemap}
        ortho={ortho}
        buildings={world === "earth" ? buildings : false}
        world={world}
        skySurvey={skySurvey}
        marsShade={marsShade && world === "mars"}
        landmarkLabels={landmarkLabels}
        chromeHidden={cleanMap}
        relatedPlaces={relatedPlaces}
        storyStops={storyStops}
        htmcOn={htmcOn && world === "earth"}
        htmcYear={htmcYear}
        htmcOpacity={htmcOpacity}
        ohmOn={ohmOn && world === "earth"}
        ohmYear={ohmYear}
        iiifUrl={world === "earth" ? iiifUrl : ""}
        iiifOpacity={iiifOpacity}
        lidarOn={lidarOn && world === "earth"}
        lidarFunction={lidarFunction}
        lidarOpacity={lidarOpacity}
        lidarSwipe={lidarSwipe && !cleanMap}
        supplyChain={activeSupply}
        placing={placing}
        measuring={measureOn}
        selectedId={selectedId}
        routePlayback={routePlayback}
        drawingRoute={drawingRoute}
        routeDraft={routeDraftPoints()}
        measureMode={measureMode}
        measurePoints={measurePoints}
        focus={focus}
        clusterPins={world === "earth" ? clusterPins : false}
        nlcdEnabled={nlcdEnabled && nlcdAvailable}
        nlcdYear={
          nlcdCompare
            ? nlcdSwipeOn
              ? nlcdYearRight
              : nlcdAbSide === "left"
                ? nlcdYearLeft
                : nlcdYearRight
            : nlcdYear
        }
        nlcdOpacity={nlcdOpacity}
        nlcdSwipe={nlcdCompare && nlcdSwipeOn && nlcdEnabled && nlcdAvailable && (phone ? layersOpen : !nlcdCollapsed)}
        nlcdYearLeft={nlcdYearLeft}
        showRouteLines={showRouteLines}
        overlayData={guideMode === "studio" && guideStepsOpen ? null : vectorData}
        dronePoints={guideMode === "studio" && guideStepsOpen ? null : droneOn ? filteredDronePoints : null}
        droneTracks={guideMode === "studio" && guideStepsOpen ? null : droneOn ? filteredDroneTracks : null}
        droneSelectedId={droneSelectedId}
        onDroneSelect={(id) => setDroneSelectedId(id)}
        mmeFootprints={mmeFootprints}
        mmeOverlay={mmeOverlay}
        atlasPins={guideMode === "songs" && guideStepsOpen ? atlasPins : []}
        atlasBuffer={guideMode === "songs" && guideStepsOpen ? atlasBuffer : null}
        atlasPick={atlasPick}
        onAtlasPick={(lat, lng) => setAtlasBufferCenter({ lat, lng })}
        onAtlasSelect={(id) => {
          const pin = atlasPins.find((entry) => entry.id === id);
          if (!pin) return;
          setSongMapCaption(pin.kind === "birthplace" ? `Artist birthplace: ${pin.place}` : pin.kind === "top10" ? `Top 10 place: ${pin.place || pin.title}` : `Place in song: ${pin.place}`);
          setFocus({ center: [pin.lng, pin.lat], zoom: 6, nonce: Date.now() });
          if (pin.kind === "birthplace" || pin.kind === "place") {
            setArtistPopupId(pin.id);
            if (pin.kind === "birthplace") {
              setArtistFilterId(pin.id);
              setListeningTab("places");
              setListeningAtlas((current) => current === "places" ? "birthplaces" : current);
            }
          }
        }}
        onMmeSelect={(id) => {
          const map = mmeMaps.find((entry) => entry.map_id === id);
          if (map) selectMme(map);
        }}
        osmOverlay={vectorOn.includes("osm-overlays")}
        eventPins={guideMode === "studio" && guideStepsOpen ? [] : eventsOn ? events.map((event) => ({ id: event.id, title: event.title, lat: event.lat, lon: event.lon, color: EVENT_COLORS[event.type] })) : []}
        selectedEventId={selectedEventId}
        studioRegions={guideMode === "studio" ? studioRegions : null}
        studioPaint={studioPaint}
        studioPins={guideMode === "studio" ? studioPayload.pins : []}
        studioRoute={guideMode === "studio" && studioMode === "pins" && studioPayload.route}
        onOverlayClick={(feature) => setVectorPopup(feature)}
        onEventSelect={(id) => {
          setSelectedEventId(id);
          setGuideOpen(false);
          setGuideStepsOpen(false);
          setGuidePreview(null);
          setEventsOpen(false);
          const event = events.find((row) => row.id === id);
          if (event) setFocus({ center: [event.lon, event.lat], zoom: 14, nonce: Date.now() });
        }}
        onStudioRegion={(id) => {
          if (studioMode !== "regions") return;
          const color = studioPayload.categories.find((category) => category.id === studioCategory)?.color ?? "#8d4328";
          setStudioPayload((payload) => {
            const painted = { ...payload.painted };
            if (painted[id]) delete painted[id];
            else painted[id] = color;
            return { ...payload, painted };
          });
        }}
        onNlcdSwipe={() => undefined}
        onZoom={setMapZoom}
        onBounds={setMapBounds}
        onView={setMapView}
        onSelect={(id) => {
          const item = items.find((row) => row.id === id);
          if (item && isStoryMapItem(item)) {
            window.location.href = `/stories/${encodeURIComponent(item.id)}`;
            return;
          }
          setLinkedPlace(null);
          setSelectedId(id);
          setDrawerCollapsed(false);
          if (guideMode !== "upload" && guideMode !== "studio") {
            setGuideOpen(false);
            setGuideStepsOpen(false);
            setGuidePreview(null);
            setFiltersOpen(false);
            setFiltersCollapsed(true);
          }
        }}
        onPlaceSelect={(place) => {
          setLinkedPlace(place);
          const owner = items.find((item) => item.related_places.some((entry) => entry.name === place.name && Math.abs(entry.lat - place.lat) < 0.0002 && Math.abs(entry.lng - place.lng) < 0.0002));
          if (owner && isStoryMapItem(owner)) {
            window.location.href = `/stories/${encodeURIComponent(owner.id)}`;
            return;
          }
          if (owner) setSelectedId(owner.id);
          setGuideOpen(false);
          setGuideStepsOpen(false);
          setGuidePreview(null);
          setFocus({ center: [place.lng, place.lat], zoom: place.confidence === "needs-check" ? 15 : 12, nonce: Date.now() });
        }}
        onMeasure={(lat, lon) => setMeasurePoints((points) => [...points, { lat, lon }])}
        onPlace={(lat, lon) => {
          if (eventPlacing) {
            setEventDraft((draft) => ({ ...draft, lat: lat.toFixed(6), lon: lon.toFixed(6) }));
            setEventPlacing(false);
            return;
          }
          if (guideMode === "upload") {
            setUploadPlaced({ lat: lat.toFixed(6), lon: lon.toFixed(6) });
            setUploadStops((stops) => [...stops, { name: `Map stop ${stops.length + 1}`, lat, lng: lon, snippet: "Added from the map.", confidence: "medium", keep: true }]);
            return;
          }
          if (guideMode === "studio" && studioMode === "pins") {
            const title = window.prompt("Pin title") || "Life pin";
            setStudioPayload((payload) => ({
              ...payload,
              pins: [...payload.pins, { id: `${Date.now()}`, title, date: new Date().toISOString().slice(0, 10), note: "", photo: "", lat, lng: lon }],
            }));
            setPlacing(false);
            return;
          }
          setForm((prev) => ({ ...prev, lat: lat.toFixed(6), lon: lon.toFixed(6) }));
          setPlacing(false);
        }}
        onRoutePoint={(lon, lat) => {
          setForm((prev) => {
            const next = [...(parseRouteCoords(prev.route_coords) ?? []), [Number(lon.toFixed(6)), Number(lat.toFixed(6))] as RouteCoord];
            return { ...prev, route_coords: JSON.stringify(next) };
          });
        }}
      />

      {guideStepsOpen && guideMode === "songs" && !cleanMap && madeYouMode === "books" && (
        <ReadingRoom
          birthYear={birthYear}
          onBirthYear={setBirthYear}
          onHome={() => { setListeningMapOpen(false); setGuideMode(null); setGuideStepsOpen(false); setGuideOpen(true); setAtlasPins([]); }}
          onMadeYouMode={setMadeYouMode}
          onAtlasMap={(state) => { setAtlasPins(state.pins); }}
          onMapBrowse={(state) => {
            setListeningMapOpen(state.open);
            if (state.open && state.target) setFocus({ center: [state.target.lng, state.target.lat], zoom: 6, nonce: Date.now() });
          }}
        />
      )}
      {guideStepsOpen && guideMode === "songs" && !cleanMap && madeYouMode === "movies" && (
        <ViewingRoom
          birthYear={birthYear}
          onBirthYear={setBirthYear}
          phone={phone}
          onHome={() => { setListeningMapOpen(false); setSongPhoneView({ open: false, zone: "video" }); setGuideMode(null); setGuideStepsOpen(false); setGuideOpen(true); setAtlasPins([]); }}
          onMadeYouMode={setMadeYouMode}
          onAtlasMap={(state) => { atlasPinsRef.current = state.pins; setAtlasPins(state.pins); }}
          onPhoneMovieView={onPhoneMovieView}
          onMapBrowse={(state) => {
            setListeningMapOpen(state.open);
            if (!state.open) return;
            if (state.target) {
              setFocus({ center: [state.target.lng, state.target.lat], zoom: 6, nonce: Date.now() });
              return;
            }
            fitGuideBounds(atlasPinsRef.current.map((pin) => ({ lat: pin.lat, lon: pin.lng })), { top: 170, bottom: 90, left: 48, right: 48 }, 2.8);
          }}
        />
      )}
      {guideStepsOpen && guideMode === "songs" && !cleanMap && madeYouMode === "songs" && (
        <ListeningRoom
          madeYouMode={madeYouMode}
          onMadeYouMode={setMadeYouMode}
          tabRequest={listeningTab}
          atlasRequest={listeningAtlas}
          artistFilterId={artistFilterId}
          playAtlasId={playAtlasId}
          onClearArtistFilter={() => { setArtistFilterId(null); setArtistPopupId(null); setPlayAtlasId(null); }}
          birthYear={birthYear}
          onBirthYear={setBirthYear}
          placesSongs={items.filter((item) => item.culture_kind === "song")}
          onPhoneSongView={onPhoneSongView}
          onStopPlayback={() => setNowPlaying(null)}
          onMapBrowse={(state) => {
            setListeningMapOpen(state.open);
            if (state.open && state.target) setFocus({ center: [state.target.lng, state.target.lat], zoom: 6, nonce: Date.now() });
          }}
          onHome={() => { setListeningMapOpen(false); setSongPhoneView({ open: false, zone: "video" }); setGuideMode(null); setGuideStepsOpen(false); setGuidePreview(null); setGuideOpen(true); setSongPins([]); setSongMapCaption(""); setNowPlaying(null); setSelectedId(null); setArtistPopupId(null); setArtistFilterId(null); setPlayAtlasId(null); }}
          player={nowPlaying ? (
            <SongPlayer
              ref={songPlayerRef}
              docked
              track={nowPlaying}
              onCue={(cue) => setFocus({ center: [cue.lng, cue.lat], zoom: 8, pitch: 35, bearing: 12, nonce: Date.now() })}
              onClose={() => setNowPlaying(null)}
            />
          ) : <p className="help">Pick a song to dock the player here.</p>}
          onPickPlacesSong={(song) => {
            setSelectedId(song.id);
            setSongPins(song.related_places);
            const place = song.related_places[0]?.name;
            setSongMapCaption(place ? `Place in song: ${place}` : "");
            if (song.lat !== null && song.lon !== null) setFocus({ center: [song.lon, song.lat], zoom: 6, nonce: Date.now() });
          }}
          bufferCenter={atlasBufferCenter}
          onBufferClear={() => { setAtlasBufferCenter(null); setAtlasBuffer(null); setAtlasPick(false); }}
          onAtlasMap={(state) => {
            setAtlasPins(state.pins);
            setAtlasBuffer(state.buffer);
            setAtlasPick(state.pickMode);
          }}
          onAtlasFocus={(pin) => {
            setSongMapCaption(pin.kind === "birthplace" ? `Artist birthplace: ${pin.place}` : pin.kind === "top10" ? `Top 10 place: ${pin.place || pin.title}` : `Place in song: ${pin.place}`);
            setFocus({ center: [pin.lng, pin.lat], zoom: 6, nonce: Date.now() });
          }}
          onContext={(context: SongContext | null, song) => {
            const pins: RelatedPlace[] = [];
            if (context?.hometown) {
              setSongMapCaption(`${context.hometownKind === "birthplace" ? "Artist birthplace" : "Artist hometown"}: ${context.hometown}`);
            }
            if (context?.hometown && context.hometownLat !== null && context.hometownLng !== null) {
              pins.push({ name: context.hometown, lat: context.hometownLat, lng: context.hometownLng, snippet: context.hometownKind === "birthplace" ? "Artist birthplace" : "Artist hometown" });
            }
            for (const place of context?.places ?? []) pins.push({ name: place.name, lat: place.lat, lng: place.lng, snippet: "Place reference" });
            setSongPins(pins);
            if (song.videoId) setNowPlaying({ videoId: song.videoId, start: 0, title: `${song.title} — ${song.artist}`, rank: song.rank ?? null, spotifyUrl: null, cues: song.cues });
            const focusPin = pins[0];
            if (focusPin) setFocus({ center: [focusPin.lng, focusPin.lat], zoom: 5.5, nonce: Date.now() });
          }}
        />
      )}
      {guideStepsOpen && guideMode === "stories" && (
        <StoriesShelf
          items={items}
          selectedId={guidePreview?.kind === "story" ? guidePreview.id : null}
          phone={phone}
          onBack={() => { setGuideStepsOpen(false); setGuideMode(null); setGuidePreview(null); setGuideOpen(true); }}
          onShowOnMap={() => { setGuideOpen(false); setGuideStepsOpen(false); setGuidePreview(null); }}
          onSelect={(story) => setGuidePreview({ kind: "story", id: story.id })}
          onImported={() => { void refresh().catch(() => setError("Could not reload stories.")); }}
        />
      )}
      {guidePreview?.kind === "story" && (() => {
        const story = items.find((item) => item.id === guidePreview.id);
        if (!story) return null;
        return (
          <StoryPreview
            item={story}
            phone={phone}
            onBack={() => setGuidePreview(null)}
            onShowOnMap={() => {
              if (story.lat !== null && story.lon !== null) setFocus({ center: [story.lon, story.lat], zoom: 12, nonce: Date.now() });
              setSelectedId(story.id);
              setGuideOpen(false);
              setGuideStepsOpen(false);
              setGuidePreview(null);
            }}
          />
        );
      })()}
      {guideStepsOpen && guideMode === "gis" && (
        <LayerManager
          filter={layerFilter}
          onFilter={setLayerFilter}
          vectors={vectorOn}
          errors={vectorErrors}
          loadingLayers={vectorLoading}
          activeLayerCount={vectorOn.length + (ohmOn ? 1 : 0) + (htmcOn ? 1 : 0) + (lidarOn ? 1 : 0) + (droneOn ? 1 : 0) + (mmeOn ? 1 : 0) + (nlcdEnabled ? 1 : 0)}
          onClearLayers={() => {
            setVectorOn([]);
            setOhmOn(false);
            setHtmcOn(false);
            setLidarOn(false);
            setDroneOn(false);
            setMmeOn(false);
            setNlcdEnabled(false);
            setVectorData(null);
          }}
          ohmOn={ohmOn}
          onOhm={setOhmOn}
          phone={phone}
          onBack={() => { setGuideStepsOpen(false); setGuideMode(null); setGuidePreview(null); setGuideOpen(true); }}
          onShowOnMap={() => { setGuideOpen(false); setGuideStepsOpen(false); setGuidePreview(null); }}
          lidarOn={lidarOn}
          lidarOpacity={lidarOpacity}
          onLidarOpacity={setLidarOpacity}
          roadsNote={roadsNote}
          droneOn={droneOn}
          onToggleDrone={() => setDroneOn((value) => !value)}
          droneFilters={droneFilters}
          onDroneFilters={setDroneFilters}
          droneOptions={droneOptions}
          droneCount={filteredDronePoints?.features.length ?? 0}
          onZoomDroneSelection={zoomToDroneSelection}
          mmeOn={mmeOn}
          onToggleMme={() => setMmeOn((value) => !value)}
          mmeCount={mmeMaps.length}
          orthomosaics={mmeOn ? (
            <OrthomosaicPanel
              maps={mmeMaps}
              gates={mmeGates}
              onToggleGate={(gate) => setMmeGates((current) => ({ ...current, [gate]: !current[gate] }))}
              selectedId={mmeSelectedId}
              opacity={mmeOpacity}
              onOpacity={setMmeOpacity}
              demMode={mmeDemMode}
              onDemMode={setMmeDemMode}
              demOpacity={mmeDemOpacity}
              onDemOpacity={setMmeDemOpacity}
              onSelect={selectMme}
              privateIncluded={mmePrivateIncluded}
            />
          ) : null}
          onToggleVector={(id) => setVectorOn((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])}
          rasters={{
            ortho: ortho !== "none",
            htmc: htmcOn,
            lidar: lidarOn,
            nlcd: nlcdEnabled,
            iiif: Boolean(iiifUrl),
          }}
          onToggleRaster={(id) => {
            if (id === "ortho") setOrtho((value) => value === "none" ? "swiss" : "none");
            if (id === "htmc") setHtmcOn((value) => !value);
            if (id === "lidar") setLidarOn((value) => !value);
            if (id === "nlcd") setNlcdEnabled((value) => !value);
            if (id === "iiif") {
              if (iiifUrl) setIiifUrl("");
              else setPass4Panel("maps");
            }
          }}
        />
      )}
      {guideStepsOpen && guideMode === "worlds" && (
        <WorldsExplorer
          world={world}
          phone={phone}
          onBack={() => { if (world !== "earth") switchWorld("earth"); setGuideStepsOpen(false); setGuideMode(null); setGuidePreview(null); setGuideOpen(true); }}
          onShowOnMap={() => { setGuideOpen(false); setGuideStepsOpen(false); setGuidePreview(null); }}
          onWorld={(next) => { switchWorld(next); setGuidePreview({ kind: "world", id: next }); }}
        />
      )}
      {guidePreview?.kind === "world" && (
        <WorldPreview
          world={guidePreview.id}
          phone={phone}
          onBack={() => setGuidePreview(null)}
          onShowOnMap={() => { switchWorld(guidePreview.id); setGuideOpen(false); setGuideStepsOpen(false); setGuidePreview(null); }}
        />
      )}
      {guideStepsOpen && guideMode === "upload" && (
        <UploadWizard
          placed={uploadPlaced}
          stops={uploadStops}
          onStops={setUploadStops}
          onPlacing={(value) => setPlacing(value)}
          onClose={() => { setGuideMode(null); setGuideStepsOpen(false); setGuidePreview(null); }}
          onSaved={(text) => { setMessage(text); setUploadBanner(text); }}
          onDraft={setUploadDraft}
          onPlace={(lat, lon) => {
            setUploadPlaced({ lat, lon });
            setFocus({ center: [Number(lon), Number(lat)], zoom: 12, nonce: Date.now() });
          }}
          onPublished={(item) => {
            setItems((current) => current.some((entry) => entry.id === item.id) ? current : [item, ...current]);
            setSelectedId(item.id);
            if (item.lat !== null && item.lon !== null) setFocus({ center: [item.lon, item.lat], zoom: 14, nonce: Date.now() });
          }}
          phone={phone}
          onBack={() => { setGuideStepsOpen(false); setGuideMode(null); setGuidePreview(null); setGuideOpen(true); }}
          onShowOnMap={() => { setPlacing(true); setGuideOpen(false); setGuideStepsOpen(false); setGuidePreview(null); }}
          onStep={(step) => { setUploadStep(step); if (step > 1) setGuidePreview({ kind: "upload", step }); else setGuidePreview(null); }}
        />
      )}
      {guidePreview?.kind === "upload" && (
        <UploadPreview
          step={uploadStep}
          kind={uploadDraft.kind || "photo"}
          placed={uploadPlaced ?? (uploadDraft.lat && uploadDraft.lon ? { lat: uploadDraft.lat, lon: uploadDraft.lon } : null)}
          title={uploadDraft.title}
          category={uploadDraft.category}
          previewUrl={uploadDraft.previewUrl}
          phone={phone}
          onBack={() => setGuidePreview(null)}
          onShowOnMap={() => { setPlacing(true); setGuideOpen(false); setGuideStepsOpen(false); setGuidePreview(null); }}
        />
      )}
      {guideStepsOpen && guideMode === "studio" && (
        <MapStudio
          payload={studioPayload}
          onPayload={setStudioPayload}
          mode={studioMode}
          onMode={(mode) => { setStudioMode(mode); setPlacing(mode === "pins"); }}
          title={studioTitle}
          subtitle={studioSubtitle}
          credit={studioCredit}
          onTitle={setStudioTitle}
          onSubtitle={setStudioSubtitle}
          onCredit={setStudioCredit}
          activeCategory={studioCategory}
          onCategory={setStudioCategory}
          savedId={studioSavedId}
          message={studioMessage}
          phone={phone}
          onBack={() => { setGuideStepsOpen(false); setGuideMode(null); setGuidePreview(null); setGuideOpen(true); }}
          onShowOnMap={() => { setGuideOpen(false); setGuideStepsOpen(false); setGuidePreview(null); }}
          onExport={() => void exportPosterCard({
            title: studioTitle || "Where I've Been",
            payload: studioPayload,
            mode: studioMode,
            regions: studioRegions,
          })}
          onPreview={() => void exportPosterCard({
            title: studioTitle || "Where I've Been",
            payload: studioPayload,
            mode: studioMode,
            regions: studioRegions,
            preview: true,
          })}
          onSave={() => {
            void fetch("/api/maps", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ title: studioTitle, subtitle: studioSubtitle, mode: studioMode, contributor_name: studioCredit, payload: studioPayload }),
            }).then(async (res) => {
              const data = await res.json();
              if (!res.ok) setStudioMessage(data.error || "Could not save");
              else {
                setStudioSavedId(data.id);
                setStudioMessage("Map saved.");
              }
            });
          }}
        />
      )}
      {guideStepsOpen && eventsOpen && (
        <EventsCalendar
          events={events}
          selectedId={selectedEventId}
          view={eventView}
          onView={setEventView}
          placing={eventPlacing}
          draft={eventDraft}
          message={eventMessage}
          phone={phone}
          onBack={() => { setGuideStepsOpen(false); setGuideMode(null); setGuidePreview(null); setEventsOpen(false); setGuideOpen(true); }}
          onShowOnMap={() => { setGuideOpen(false); setGuideStepsOpen(false); setGuidePreview(null); setEventsOpen(false); }}
          onSeeOnMap={(event) => {
            setSelectedEventId(event.id);
            setEventsOn(true);
            setFocus({ center: [event.lon, event.lat], zoom: 14, nonce: Date.now() });
            setGuideOpen(false);
            setGuideStepsOpen(false);
            setGuidePreview(null);
            setEventsOpen(false);
          }}
          onClose={() => { setEventsOpen(false); setGuideStepsOpen(false); setGuidePreview(null); }}
          onDraft={setEventDraft}
          onPlace={() => { setEventPlacing(true); setPlacing(true); }}
          onSelect={(event) => {
            setSelectedEventId(event.id);
            setEventsOn(true);
            setGuidePreview({ kind: "event", id: event.id });
          }}
          onSave={() => {
            void fetch("/api/events", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(eventDraft),
            }).then(async (res) => {
              const data = await res.json();
              if (!res.ok) setEventMessage(data.error || "Could not save event");
              else {
                setEventMessage("Event saved.");
                setEventsOn(true);
                const refreshed = await fetch("/api/events").then((r) => r.json());
                setEvents(refreshed.events ?? []);
              }
            });
          }}
        />
      )}
      {guidePreview?.kind === "event" && (() => {
        const event = events.find((row) => row.id === guidePreview.id);
        if (!event) return null;
        return (
          <EventPreview
            event={event}
            phone={phone}
            onBack={() => setGuidePreview(null)}
            onShowOnMap={() => {
              setSelectedEventId(event.id);
              setEventsOn(true);
              setFocus({ center: [event.lon, event.lat], zoom: 14, nonce: Date.now() });
              setGuideOpen(false);
              setGuideStepsOpen(false);
              setGuidePreview(null);
              setEventsOpen(false);
            }}
          />
        );
      })()}
      {selectedEventId && !eventsOpen && (() => {
        const event = events.find((row) => row.id === selectedEventId);
        if (!event) return null;
        return (
          <div className="event-day-dialog event-map-popup" role="dialog" aria-label={event.title}>
            <header>
              <h3>{event.title}</h3>
              <button type="button" className="ghost" aria-label="Close" onClick={() => setSelectedEventId(null)}>×</button>
            </header>
            <p className="help">{[event.time, event.place || event.venue].filter(Boolean).join(" · ")}</p>
            {event.description && !/\b(confirmed|annual-estimated)\b/.test(event.description) && <p>{event.description}</p>}
          </div>
        );
      })()}
      {selectedDrone && (
        <DroneFlightCard
          flight={selectedDrone}
          onZoom={() => zoomToDrone(selectedDrone.id)}
          onClose={() => setDroneSelectedId(null)}
        />
      )}

      {vectorPopup && (
        <div className="vector-popup">
          <button type="button" className="panel-collapse" onClick={() => setVectorPopup(null)}>Close</button>
          <h2>{vectorPopup.name}</h2>
          <p className="help">{vectorPopup.layer}</p>
          {Object.entries(vectorPopup.props).filter(([key]) => !key.startsWith("_")).slice(0, 6).map(([key, value]) => (
            <p key={key} className="help">{key}: {String(value)}</p>
          ))}
          <button type="button" className="primary" onClick={() => {
            setFocus({ center: [vectorPopup.lng, vectorPopup.lat], zoom: 11, nonce: Date.now() });
            setFilterByView(true);
            setVectorPopup(null);
          }}>View Archive Pins Nearby</button>
        </div>
      )}

      <div className={`toolbar masthead ${toolbarCollapsed ? "is-collapsed" : ""}`}>
        <div className="masthead-band">
        <MastheadPillRow path="study" activeId={guideStepsOpen ? guideMode : null} open={studyOpen} onChoose={openOrToggleGuideCard} />
        <div className="masthead-center">
        <div className="masthead-title">
          <h1>Historical Earth Archive</h1>
          <p>From Street Corners to Deep Sky</p>
        </div>
        <div className="masthead-worlds">
          <button type="button" className="tools-toggle" title={toolbarCollapsed ? "Show the map tools" : "Hide the map tools"} onClick={() => { setToolbarCollapsed((value) => !value); setToolbarMenu(null); setMoreWorldsOpen(false); }}>
            {toolbarCollapsed ? "Show tools" : "Hide tools"}
          </button>
        </div>
        </div>
        <MastheadPillRow path="fun" activeId={guideStepsOpen ? guideMode : null} open={funOpen} onChoose={openOrToggleGuideCard} />
        </div>
        <div className="masthead-tools-row">
        {!toolbarCollapsed && (
          <div className="toolbar-actions">
            {world === "sky" && (
              <>
                <button className={skySurvey === "mellinger" ? "active" : ""} title="Show the optical Mellinger Milky Way survey" onClick={() => setSkySurvey("mellinger")}>Optical sky</button>
                <button className={skySurvey === "dss2" ? "active" : ""} title="Show the DSS2 optical sky survey" onClick={() => setSkySurvey("dss2")}>DSS2</button>
                <button className={skySurvey === "2mass" ? "active" : ""} title="Show the 2MASS infrared sky survey" onClick={() => setSkySurvey("2mass")}>2MASS</button>
              </>
            )}
            {world === "mars" && (
              <>
                <button type="button" className={!marsShade ? "active" : ""} title="Show the red Viking color mosaic of Mars" onClick={() => setMarsShade(false)}>Viking Color</button>
                <button type="button" className={marsShade ? "active" : ""} title="Show MOLA elevation hillshade of Mars" onClick={() => setMarsShade(true)}>MOLA Hillshade</button>
              </>
            )}
            {world !== "earth" && (
              <button type="button" title="Return to the Earth map" onClick={() => switchWorld("earth", { center: [SUNSPOT_BYWAY.center[0], SUNSPOT_BYWAY.center[1]], zoom: SUNSPOT_BYWAY.zoom })}>Return to Earth</button>
            )}
            {guideMode && guideMode !== "all" && (
              <button type="button" className="home-map" onClick={() => {
                if (world !== "earth") switchWorld("earth");
                setGuideMode(null);
                setGuideStepsOpen(false);
                setGuidePreview(null);
                setGuideOpen(!hideGuide);
                setFiltersOpen(false);
                setFiltersCollapsed(true);
                setTimelineOpen(false);
                setPass4Panel(null);
                setEventsOpen(false);
                setEventsOn(false);
                setShowRouteLines(false);
                setSelectedId(null);
                setVectorPopup(null);
                setPlacing(false);
                setMeasureOn(false);
                setLidarOn(false);
                setHtmcOn(false);
                setOhmOn(false);
                setNlcdEnabled(false);
              }}>← Home Map</button>
            )}
            <button type="button" title="Hide panels and show a clean map" onClick={enterCleanMap}>Clean Map</button>
            <a className="ghost" href="/admin" title="Open the archive admin page">Admin</a>
            {world === "earth" && (
              <ToolbarDropdown
                open={toolbarMenu === "basemaps"}
                label="Basemaps ▾"
                active={toolbarMenu === "basemaps"}
                onToggle={() => setToolbarMenu((value) => value === "basemaps" ? null : "basemaps")}
                onClose={closeToolbarMenu}
              >
                <p className="menu-section">Global Basemaps</p>
                {BASEMAPS.map((option) => (
                  <button key={option.id} className={basemap === option.id ? "active" : ""} onClick={() => { setBasemap(option.id); setToolbarMenu(null); }}>{basemap === option.id ? "✓ " : ""}{option.label}</button>
                ))}
                <p className="menu-section">Regional Aerials</p>
                {ORTHO_LAYERS.map((option) => (
                  <button key={option.id} className={ortho === option.id ? "active" : ""} onClick={() => { chooseOrtho(option.id); setToolbarMenu(null); }}>{ortho === option.id ? "✓ " : ""}{option.label}</button>
                ))}
              </ToolbarDropdown>
            )}
            {world === "earth" && guideMode !== "upload" && guideMode !== "gis" && guideMode !== "studio" && (
              <ToolbarDropdown
                open={toolbarMenu === "jump"}
                label="Jump To ▾"
                active={toolbarMenu === "jump"}
                onToggle={() => setToolbarMenu((value) => value === "jump" ? null : "jump")}
                onClose={closeToolbarMenu}
              >
                <button className={filters.collection === SUMMIT_COLLECTION_NAME ? "active" : ""} onClick={() => { jumpToSummitCollection(); setToolbarMenu(null); }}>Summit Inn / Cloudcroft</button>
                <button onClick={() => { switchWorld("earth", { center: [SUNSPOT_BYWAY.center[0], SUNSPOT_BYWAY.center[1]], zoom: SUNSPOT_BYWAY.zoom }); setFilters((f) => ({ ...f, collection: SUNSPOT_BYWAY.name })); setToolbarMenu(null); }}>Sunspot Solar System</button>
                <button onClick={() => { switchWorld("earth", { center: [-105.7483, 32.9643], zoom: 16.4 }); setFilters((f) => ({ ...f, collection: "Mexican Canyon Trestle Milky Way" })); setToolbarMenu(null); }}>Trestle Milky Way</button>
              </ToolbarDropdown>
            )}
            {world !== "earth" || guideMode === "worlds" ? (
              <ToolbarDropdown
                open={toolbarMenu === "space"}
                label="Space & Sky ▾"
                active={toolbarMenu === "space"}
                accent
                onToggle={() => setToolbarMenu((value) => value === "space" ? null : "space")}
                onClose={closeToolbarMenu}
              >
                <button className={world === "moon" ? "active" : ""} onClick={() => { switchWorld("moon"); setToolbarMenu(null); }}>Moon</button>
                <button className={world === "mars" ? "active" : ""} onClick={() => { switchWorld("mars"); setToolbarMenu(null); }}>Mars</button>
                <button className={world === "sky" ? "active" : ""} onClick={() => { switchWorld("sky"); setToolbarMenu(null); }}>Deep Sky</button>
                <button onClick={() => { switchWorld("earth", { center: [-105.7483, 32.9643], zoom: 16.4 }); setFilters((f) => ({ ...f, collection: "Mexican Canyon Trestle Milky Way" })); setToolbarMenu(null); }}>Trestle Milky Way</button>
                <button onClick={() => { switchWorld("earth", { center: [SUNSPOT_BYWAY.center[0], SUNSPOT_BYWAY.center[1]], zoom: SUNSPOT_BYWAY.zoom }); setFilters((f) => ({ ...f, collection: SUNSPOT_BYWAY.name })); setToolbarMenu(null); }}>Sunspot Solar System</button>
                <button onClick={() => { setGuideMode("all"); setGuideOpen(false); setGuideStepsOpen(false); setGuidePreview(null); setToolbarMenu(null); }}>All Tools</button>
              </ToolbarDropdown>
            ) : guideMode === "explore" ? (
              <ToolbarDropdown open={toolbarMenu === "explore"} label="Explore & Filters ▾" active={toolbarMenu === "explore"} accent onToggle={() => setToolbarMenu((value) => value === "explore" ? null : "explore")} onClose={closeToolbarMenu}>
                <button onClick={() => { setFiltersOpen(true); setFiltersCollapsed(false); setToolbarMenu(null); }}>Filters</button>
                <button className={showRouteLines ? "active" : ""} onClick={() => { setShowRouteLines((value) => !value); setToolbarMenu(null); }}>Show Route Lines / Arcs</button>
                <button onClick={() => { openContributors(); setToolbarMenu(null); }}>Contributors</button>
                <button onClick={() => { setGuideMode("all"); setGuideOpen(false); setGuideStepsOpen(false); setGuidePreview(null); setToolbarMenu(null); }}>All Tools</button>
              </ToolbarDropdown>
            ) : guideMode === "upload" ? (
              <ToolbarDropdown open={toolbarMenu === "contribute"} label="Contribute ▾" active={toolbarMenu === "contribute"} accent onToggle={() => setToolbarMenu((value) => value === "contribute" ? null : "contribute")} onClose={closeToolbarMenu}>
                <button onClick={() => { setForm((prev) => ({ ...prev, world })); setModal("contribute"); setError(""); setMessage(""); setToolbarMenu(null); }}>Contribute</button>
                <button onClick={() => { setModal("guide"); setToolbarMenu(null); }}>Digitize Guide</button>
                <button onClick={() => { openContributors(); setToolbarMenu(null); }}>Contributors</button>
                <button onClick={() => { setGuideMode("all"); setGuideOpen(false); setGuideStepsOpen(false); setGuidePreview(null); setToolbarMenu(null); }}>All Tools</button>
              </ToolbarDropdown>
            ) : guideMode === "songs" ? (
              <ToolbarDropdown open={toolbarMenu === "listening"} label="Listening Room ▾" active={toolbarMenu === "listening"} accent onToggle={() => setToolbarMenu((value) => value === "listening" ? null : "listening")} onClose={closeToolbarMenu}>
                <button onClick={() => { setGuideMode("songs"); setGuideOpen(true); setGuideStepsOpen(true); setListeningTab(birthYear <= 1945 ? "silent" : birthYear <= 1964 ? "boomer" : birthYear <= 1980 ? "genx" : "millennial"); setToolbarMenu(null); }}>Songs That Made You</button>
                <button onClick={() => { setGuideMode("songs"); setGuideOpen(true); setGuideStepsOpen(true); setListeningTab("places"); setListeningAtlas("places"); setToolbarMenu(null); }}>Places in Songs</button>
                <button onClick={() => { setGuideMode("songs"); setGuideOpen(true); setGuideStepsOpen(true); setListeningTab("places"); setListeningAtlas("birthplaces"); setToolbarMenu(null); }}>Artist Birthplaces</button>
                <button onClick={() => { setGuideMode("songs"); setGuideOpen(true); setGuideStepsOpen(true); setListeningTab("top10"); setToolbarMenu(null); }}>Top 10 of My Life</button>
                <button className={showRouteLines ? "active" : ""} onClick={() => { setShowRouteLines((value) => !value); setToolbarMenu(null); }}>Route Lines</button>
                <button onClick={() => { setGuideMode("all"); setGuideOpen(false); setGuideStepsOpen(false); setGuidePreview(null); setToolbarMenu(null); }}>All Tools</button>
              </ToolbarDropdown>
            ) : guideMode === "stories" ? (
              <ToolbarDropdown open={toolbarMenu === "reading"} label="Reading & Routes ▾" active={toolbarMenu === "reading"} accent onToggle={() => setToolbarMenu((value) => value === "reading" ? null : "reading")} onClose={closeToolbarMenu}>
                <button className={filters.sources.includes("substack") ? "active" : ""} onClick={() => { setGuideMode("stories"); setGuideOpen(true); setGuideStepsOpen(true); if (!filters.sources.includes("substack")) toggleStorySource("substack"); setToolbarMenu(null); }}>Substack</button>
                <button className={filters.sources.includes("articles") ? "active" : ""} onClick={() => { setGuideMode("stories"); setGuideOpen(true); setGuideStepsOpen(true); if (!filters.sources.includes("articles")) toggleStorySource("articles"); setToolbarMenu(null); }}>X Articles</button>
                <button className={filters.sources.includes("books") ? "active" : ""} onClick={() => { setGuideMode("stories"); setGuideOpen(true); setGuideStepsOpen(true); if (!filters.sources.includes("books")) toggleStorySource("books"); setToolbarMenu(null); }}>Books</button>
                <button className={showRouteLines ? "active" : ""} onClick={() => { setShowRouteLines((value) => !value); setToolbarMenu(null); }}>Show Route Lines / Arcs</button>
                <button onClick={() => { setGuideMode("all"); setGuideOpen(false); setGuideStepsOpen(false); setGuidePreview(null); setToolbarMenu(null); }}>All Tools</button>
              </ToolbarDropdown>
            ) : guideMode === "gis" ? (
              <>
                <ToolbarDropdown open={toolbarMenu === "gis"} label="GIS & Layers ▾" active={toolbarMenu === "gis"} accent onToggle={() => setToolbarMenu((value) => value === "gis" ? null : "gis")} onClose={closeToolbarMenu}>
                  <button onClick={() => { setGuideMode("gis"); setGuideOpen(true); setGuideStepsOpen(true); setPass4Panel("maps"); setToolbarMenu(null); }}>GIS Analysis</button>
                  <button onClick={() => { setGuideMode("gis"); setGuideOpen(true); setGuideStepsOpen(true); setToolbarMenu(null); }}>Raster vs Vector</button>
                  <button onClick={() => { setGuideMode("all"); setGuideOpen(false); setGuideStepsOpen(false); setGuidePreview(null); setToolbarMenu(null); }}>All Tools</button>
                </ToolbarDropdown>
                <ToolbarDropdown open={toolbarMenu === "drones"} label="Drone & Orthos ▾" active={toolbarMenu === "drones"} accent onToggle={() => setToolbarMenu((value) => value === "drones" ? null : "drones")} onClose={closeToolbarMenu}>
                  <button className={droneOn ? "active" : ""} onClick={() => { setDroneOn(true); setGuideMode("gis"); setGuideOpen(true); setGuideStepsOpen(true); setToolbarMenu(null); }}>Drone Flights</button>
                  <button className={mmeOn ? "active" : ""} onClick={() => { setMmeOn(true); setGuideMode("gis"); setGuideOpen(true); setGuideStepsOpen(true); setLayersOpen(true); setToolbarMenu(null); }}>Aerial Orthomosaics + DEMs</button>
                  <button className={showRouteLines ? "active" : ""} onClick={() => { setShowRouteLines((value) => !value); setToolbarMenu(null); }}>Show Route Lines / Arcs</button>
                </ToolbarDropdown>
              </>
            ) : guideMode === "studio" ? (
              <ToolbarDropdown open={toolbarMenu === "studio"} label="Map Studio ▾" active={toolbarMenu === "studio"} accent onToggle={() => setToolbarMenu((value) => value === "studio" ? null : "studio")} onClose={closeToolbarMenu}>
                <button className={showRouteLines ? "active" : ""} onClick={() => { setShowRouteLines((value) => !value); setToolbarMenu(null); }}>Route Lines / Arcs</button>
                <button onClick={() => { setFiltersOpen(true); setFiltersCollapsed(false); setToolbarMenu(null); }}>Filters</button>
                <button onClick={() => { setGuideMode("all"); setGuideOpen(false); setGuideStepsOpen(false); setGuidePreview(null); setToolbarMenu(null); }}>All Tools</button>
              </ToolbarDropdown>
            ) : guideMode === "events" ? (
              <ToolbarDropdown open={toolbarMenu === "events"} label="Events & Archive ▾" active={toolbarMenu === "events"} accent onToggle={() => setToolbarMenu((value) => value === "events" ? null : "events")} onClose={closeToolbarMenu}>
                <button onClick={() => { setEventsOn(true); setEventsOpen(true); setGuideMode("events"); setGuideOpen(true); setGuideStepsOpen(true); setToolbarMenu(null); }}>Events</button>
                <button onClick={() => { setFiltersOpen(true); setFiltersCollapsed(false); setToolbarMenu(null); }}>Filters</button>
                <button onClick={() => { setForm((prev) => ({ ...prev, world })); setModal("contribute"); setError(""); setMessage(""); setToolbarMenu(null); }}>Contribute</button>
                <button onClick={() => { setGuideMode("all"); setGuideOpen(false); setGuideStepsOpen(false); setGuidePreview(null); setToolbarMenu(null); }}>All Tools</button>
              </ToolbarDropdown>
            ) : (
              <>
                <ToolbarDropdown open={toolbarMenu === "gis"} label="GIS & Layers ▾" active={toolbarMenu === "gis"} onToggle={() => setToolbarMenu((value) => value === "gis" ? null : "gis")} onClose={closeToolbarMenu}>
                  <button onClick={() => { setGuideMode("all"); setGuideOpen(false); setGuideStepsOpen(false); setGuidePreview(null); setToolbarMenu(null); }}>All Tools</button>
                  <button onClick={() => { setGuideMode("gis"); setGuideOpen(true); setGuideStepsOpen(true); setPass4Panel("maps"); setToolbarMenu(null); }}>GIS Analysis</button>
                  <button className={droneOn ? "active" : ""} onClick={() => { setDroneOn(true); setGuideMode("gis"); setGuideOpen(true); setGuideStepsOpen(true); setToolbarMenu(null); }}>Drone Flights</button>
                  <button className={mmeOn ? "active" : ""} onClick={() => { setMmeOn(true); setGuideMode("gis"); setGuideOpen(true); setGuideStepsOpen(true); setLayersOpen(true); setToolbarMenu(null); }}>Aerial Orthomosaics</button>
                  <button className={showRouteLines ? "active" : ""} onClick={() => { setShowRouteLines((value) => !value); setToolbarMenu(null); }}>Show Route Lines / Arcs</button>
                </ToolbarDropdown>
                <ToolbarDropdown open={toolbarMenu === "archive"} label="Archive ▾" active={toolbarMenu === "archive"} onToggle={() => setToolbarMenu((value) => value === "archive" ? null : "archive")} onClose={closeToolbarMenu}>
                  <button onClick={() => { setEventsOn(true); setEventsOpen(true); setGuideMode("events"); setGuideOpen(true); setGuideStepsOpen(true); setToolbarMenu(null); }}>Events</button>
                  <button onClick={() => { setFiltersOpen(true); setFiltersCollapsed(false); setToolbarMenu(null); }}>Filters</button>
                  <button onClick={() => { setForm((prev) => ({ ...prev, world })); setModal("contribute"); setError(""); setMessage(""); setToolbarMenu(null); }}>Contribute</button>
                  <button onClick={() => { setModal("guide"); setToolbarMenu(null); }}>Digitize Guide</button>
                  <button onClick={() => { openContributors(); setToolbarMenu(null); }}>Contributors</button>
                  <button className={clusterPins ? "active" : ""} onClick={() => { setClusterPins((value) => !value); setToolbarMenu(null); }}>Cluster pins</button>
                  <button className={measureOn ? "active" : ""} onClick={() => { setMeasureOn((value) => !value); setSelectedId(null); setToolbarMenu(null); }}>Measure</button>
                  <button onClick={() => { setPrintOpen(true); setToolbarMenu(null); }}>Print PDF</button>
                  <button onClick={() => { setShareOpen(true); setToolbarMenu(null); }}>Share</button>
                </ToolbarDropdown>
              </>
            )}
          </div>
        )}
        <div className="path-bar" role="group" aria-label="Study Maps, add to the archive, or Have Fun">
          <button type="button" className={`path-toggle study ${studyOpen ? "on" : ""}`} aria-pressed={studyOpen} onClick={() => setStudyOpen((value) => { const next = !value; setGuideOpen(next || funOpen); return next; })}>Want to Study Maps?</button>
          <button type="button" className={`path-toggle add ${guideMode === "upload" && guideStepsOpen ? "on" : ""}`} aria-pressed={guideMode === "upload" && guideStepsOpen} onClick={() => openOrToggleGuideCard("upload")}>I Want to Add to the Archive</button>
          <button type="button" className={`path-toggle fun ${funOpen ? "on" : ""}`} aria-pressed={funOpen} onClick={() => setFunOpen((value) => { const next = !value; setGuideOpen(studyOpen || next); return next; })}>♫ Want to Have Fun?</button>
        </div>
        </div>
      </div>

      <div className="phone-bar">
        <strong>{world === "earth" ? "Historical Earth Archive" : worldLabel(world)}</strong>
        <button type="button" onClick={enterCleanMap}>Clean Map</button>
        <button type="button" className={layersOpen ? "active" : ""} onClick={() => { setLayersOpen((value) => !value); setMenuOpen(false); setFiltersOpen(false); setGuideOpen(false); }}>Layers</button>
        <button type="button" className={filtersOpen && !filtersCollapsed ? "active" : ""} onClick={() => {
          const open = !(filtersOpen && !filtersCollapsed);
          setFiltersOpen(open);
          setFiltersCollapsed(!open);
          setLayersOpen(false);
          setMenuOpen(false);
          if (open) setGuideOpen(false);
        }}>Filters</button>
        <button type="button" className={menuOpen ? "active" : ""} onClick={() => { setMenuOpen((value) => !value); setLayersOpen(false); setFiltersOpen(false); setGuideOpen(false); }}>Menu</button>
      </div>

      <div className="phone-worlds" role="group" aria-label="World switcher">
        {PRIMARY_WORLDS.map((option) => (
          <button key={option.id} type="button" data-world={option.id} className={world === option.id ? "active" : ""} onClick={() => switchWorld(option.id)}>{option.id === "sky" ? "Sky" : option.label}</button>
        ))}
        <button type="button" data-world="more" className={MORE_WORLDS.some((option) => option.id === world) ? "active" : ""} onClick={() => setMoreWorldsOpen((value) => !value)}>More ▾</button>
      </div>
      <div className="phone-path-bar" role="group" aria-label="Study Maps, add to the archive, or Have Fun">
        <button type="button" className={`path-toggle study ${studyOpen ? "on" : ""}`} aria-pressed={studyOpen} onClick={() => setStudyOpen((value) => !value)}>Want to Study Maps?</button>
        <button type="button" className={`path-toggle add ${guideMode === "upload" && guideStepsOpen ? "on" : ""}`} aria-pressed={guideMode === "upload" && guideStepsOpen} onClick={() => openOrToggleGuideCard("upload")}>I Want to Add to the Archive</button>
        <button type="button" className={`path-toggle fun ${funOpen ? "on" : ""}`} aria-pressed={funOpen} onClick={() => setFunOpen((value) => !value)}>♫ Want to Have Fun?</button>
      </div>
      {phone && !cleanMap && (studyOpen || funOpen) && !(guideStepsOpen && guideMode && guideMode !== "all") && (
        <div className="phone-pill-rows">
          {studyOpen && <MastheadPillRow path="study" activeId={guideStepsOpen ? guideMode : null} open={studyOpen} onChoose={openOrToggleGuideCard} />}
          {funOpen && <MastheadPillRow path="fun" activeId={guideStepsOpen ? guideMode : null} open={funOpen} onChoose={openOrToggleGuideCard} />}
        </div>
      )}
      {moreWorldsOpen && phone && (
        <div className="phone-sheet more-worlds-sheet">
          <div className="chip-row">
            {MORE_WORLDS.map((option) => (
              <button key={option.id} type="button" className={`chip ${world === option.id ? "on" : ""}`} onClick={() => switchWorld(option.id)}>{option.label}</button>
            ))}
          </div>
        </div>
      )}

      {layersOpen && (
        <div className="phone-sheet layers-sheet">
          <div className="sheet-handle" />
          <h2>Layers</h2>
          {world !== "earth" && (
            <button type="button" onClick={() => switchWorld("earth", { center: [SUNSPOT_BYWAY.center[0], SUNSPOT_BYWAY.center[1]], zoom: SUNSPOT_BYWAY.zoom })}>Return to Earth / Sunspot Byway</button>
          )}
          {world === "sky" && (
            <div className="chip-row">
              <button className={`chip ${skySurvey === "mellinger" ? "on" : ""}`} onClick={() => setSkySurvey("mellinger")}>Optical sky</button>
              <button className={`chip ${skySurvey === "dss2" ? "on" : ""}`} onClick={() => setSkySurvey("dss2")}>DSS2 Optical</button>
              <button className={`chip ${skySurvey === "2mass" ? "on" : ""}`} onClick={() => setSkySurvey("2mass")}>2MASS Infrared</button>
            </div>
          )}
          {world === "earth" && <div className="chip-row">
            {BASEMAPS.map((option) => (
              <button key={option.id} className={`chip ${basemap === option.id ? "on" : ""}`} onClick={() => setBasemap(option.id)}>{option.label}</button>
            ))}
          </div>}
          <div className="row">
            <button className={clusterPins ? "primary" : ""} onClick={() => setClusterPins((value) => !value)}>Cluster pins</button>
            <button className={landmarkLabels ? "primary" : ""} onClick={() => setLandmarkLabels((value) => !value)}>Landmark Labels</button>
            {world === "earth" && <button className={globe ? "primary" : ""} onClick={() => { setGlobe((v) => !v); setTerrain(false); }}>{globe ? "Globe on" : "3D globe"}</button>}
            {world === "earth" && <button className={terrain ? "primary" : ""} onClick={() => { setTerrain((value) => !value); setGlobe(false); }}>{terrain ? "3D Terrain on" : "3D Terrain"}</button>}
            {world === "earth" && <button className={buildings ? "primary" : ""} onClick={() => { setBuildings((value) => !value); setGlobe(false); }}>{buildings ? "3D Buildings on" : "3D Buildings"}</button>}
            {world === "earth" && <button className={droneOn ? "primary" : ""} onClick={() => setDroneOn((value) => !value)}>{droneOn ? "Drone Flights on" : "Drone Flights (2016–2021 · 587)"}</button>}
            {world === "earth" && <button className={mmeOn ? "primary" : ""} onClick={() => setMmeOn((value) => !value)}>{mmeOn ? "Aerial Orthomosaics on" : `Aerial Orthomosaics (${mmeMaps.length || 64})`}</button>}
            {mmeOn && (
              <OrthomosaicPanel
                maps={mmeMaps}
                gates={mmeGates}
                onToggleGate={(gate) => setMmeGates((current) => ({ ...current, [gate]: !current[gate] }))}
                selectedId={mmeSelectedId}
                opacity={mmeOpacity}
                onOpacity={setMmeOpacity}
                demMode={mmeDemMode}
                onDemMode={setMmeDemMode}
                demOpacity={mmeDemOpacity}
                onDemOpacity={setMmeDemOpacity}
                onSelect={selectMme}
                privateIncluded={mmePrivateIncluded}
              />
            )}
            {droneOn && (
              <div className="drone-controls">
                <div className="drone-summary">
                  <p className="help">{filteredDronePoints?.features.length ?? 0} flights · timeline {filters.yearStart}–{filters.yearEnd}</p>
                  <button type="button" onClick={zoomToDroneSelection} disabled={!filteredDronePoints?.features.length}>Zoom to selection</button>
                </div>
                <label>Region
                  <select value={droneFilters.region} onChange={(event) => setDroneFilters((current) => ({ ...current, region: event.target.value }))}>
                    <option value="">All regions</option>
                    {droneOptions.regions.map((region) => <option key={region}>{region}</option>)}
                  </select>
                </label>
                <label>Year
                  <select value={droneFilters.year} onChange={(event) => setDroneFilters((current) => ({ ...current, year: event.target.value }))}>
                    <option value="">All years</option>
                    {droneOptions.years.map((year) => <option key={year}>{year}</option>)}
                  </select>
                </label>
                <label>Drone
                  <select value={droneFilters.drone} onChange={(event) => setDroneFilters((current) => ({ ...current, drone: event.target.value }))}>
                    <option value="">All drones</option>
                    {droneOptions.drones.map((drone) => <option key={drone}>{drone}</option>)}
                  </select>
                </label>
              </div>
            )}
            {world === "mars" && <button className={!marsShade ? "primary" : ""} onClick={() => setMarsShade((value) => !value)}>{marsShade ? "MOLA Hillshade" : "Viking Color"}</button>}
          </div>
          {world === "earth" && (
            <>
              <label>Regional high-res imagery</label>
              <select value={ortho} onChange={(event) => chooseOrtho(event.target.value as OrthoLayer)}>
                {ORTHO_LAYERS.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
              </select>
            </>
          )}
          {world === "earth" && nlcdAvailable && (
            <NlcdControls
              enabled={nlcdEnabled}
              year={nlcdYear}
              opacity={nlcdOpacity}
              compare={nlcdCompare}
              yearLeft={nlcdYearLeft}
              yearRight={nlcdYearRight}
              swipeOn={nlcdSwipeOn}
              abSide={nlcdAbSide}
              onEnabled={setNlcdEnabled}
              onYear={setNlcdYear}
              onOpacity={setNlcdOpacity}
              onCompare={(value) => {
                setNlcdCompare(value);
                if (value) setNlcdSwipeOn(true);
              }}
              onYearLeft={setNlcdYearLeft}
              onYearRight={setNlcdYearRight}
              onSwipeOn={setNlcdSwipeOn}
              onFlip={() => {
                setNlcdSwipeOn(false);
                setNlcdAbSide((side) => (side === "left" ? "right" : "left"));
              }}
            />
          )}
        </div>
      )}

      {menuOpen && (
        <div className="phone-sheet menu-sheet">
          <div className="sheet-handle" />
          <h2>Menu</h2>
          <div className="menu-list">
            <p className="menu-section">Basemaps</p>
            {world === "earth" && BASEMAPS.map((option) => (
              <button key={option.id} className={basemap === option.id ? "primary" : ""} onClick={() => { setBasemap(option.id); setMenuOpen(false); }}>{basemap === option.id ? "✓ " : ""}{option.label}</button>
            ))}
            {world === "earth" && ORTHO_LAYERS.map((option) => (
              <button key={option.id} className={ortho === option.id ? "primary" : ""} onClick={() => { chooseOrtho(option.id); setMenuOpen(false); }}>{ortho === option.id ? "✓ " : ""}{option.label}</button>
            ))}
            <p className="menu-section">Jump To</p>
            <button className={filters.collection === SUMMIT_COLLECTION_NAME ? "primary" : ""} onClick={jumpToSummitCollection}>Summit Inn / Cloudcroft Collection</button>
            {(guideMode === "gis" || guideMode === "all") && <button className={measureOn ? "primary" : ""} onClick={() => { setMeasureOn(true); setMenuOpen(false); setSelectedId(null); }}>Measure</button>}
            <button onClick={() => { setSavedOpen(true); setMenuOpen(false); }}>Saved</button>
            <button onClick={() => { switchWorld("earth", { center: [SUNSPOT_BYWAY.center[0], SUNSPOT_BYWAY.center[1]], zoom: SUNSPOT_BYWAY.zoom }); setFilters((f) => ({ ...f, collection: SUNSPOT_BYWAY.name })); setMenuOpen(false); }}>Sunspot Scale-Model Solar System</button>
            <button onClick={() => { setModal("contribute"); setError(""); setMessage(""); setMenuOpen(false); }}>Contribute</button>
            <button onClick={() => { setModal("guide"); setMenuOpen(false); }}>Digitize Guide</button>
            <button onClick={() => { setPass4Panel("culture"); setMenuOpen(false); }}>Culture & Media</button>
            <button onClick={() => { openSupplyChain(); setMenuOpen(false); }}>Where Things Are Made</button>
            {world === "earth" && (guideMode === "gis" || guideMode === "all") && <button onClick={() => { setPass4Panel("maps"); setMenuOpen(false); }}>Historic Maps</button>}
            <button onClick={() => { setPass4Panel("tours"); setMenuOpen(false); }}>3D Tours</button>
            <button onClick={() => { setPrintOpen(true); setMenuOpen(false); }}>Print PDF</button>
            <button onClick={() => { setShareOpen(true); setMenuOpen(false); }}>Share</button>
            {(guideMode === "gis" || guideMode === "all") && <button onClick={() => { setModal("gis"); setMenuOpen(false); }}>Use in GIS</button>}
            <button onClick={() => { openContributors(); setMenuOpen(false); }}>Contributors</button>
            {(guideMode === "gis" || guideMode === "all") && <a className="ghost" href="/api/items.geojson?download=1">Download GeoJSON</a>}
            <label className="ghost file-pick">
              Overlay Local GeoJSON (Private)
              <input
                type="file"
                accept=".geojson,application/geo+json,application/json"
                hidden
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  const text = await file.text();
                  const parsed = JSON.parse(text) as { type: string; features?: unknown[] };
                  setLocalGeojson(parsed);
                  setMenuOpen(false);
                }}
              />
            </label>
            <a className="ghost" href="/admin">Admin</a>
          </div>
        </div>
      )}

      {guideStepsOpen && guideMode === "explore" && !cleanMap && (
        <ExplorePanel
          items={items.filter((item) => (item.world || "earth") === world && (["photo", "film_clip", "film_still"].includes(item.media_type) || Boolean(item.matterport_url)) && item.media_type !== "story")}
          category={exploreCategory}
          mediaTab={exploreMediaTab}
          onCategory={setExploreCategory}
          onMediaTab={setExploreMediaTab}
          onOpen={(item) => setSelectedId(item.id)}
          onShowOnMap={() => { setGuideOpen(false); setGuideStepsOpen(false); }}
          onBack={() => { setGuideMode(null); setGuideStepsOpen(false); setGuideOpen(true); }}
          onDroneFlights={() => {
            setDroneOn(true);
            setGuideMode("gis");
            setGuideOpen(true);
            setGuideStepsOpen(true);
            setPass4Panel(null);
          }}
          onFilters={() => { setFiltersOpen(true); setFiltersCollapsed(false); }}
          moreFilters={<p className="help">Subject tags and alteration filters stay available from the Filters button.</p>}
        />
      )}

      {filtersOpen && !filtersCollapsed && (
        <aside className="panel">
          <button type="button" className="panel-collapse" onClick={() => { if (phone) setFiltersOpen(false); else setFiltersCollapsed(true); }}>
            {phone ? "Close" : "Collapse"}
          </button>
          <h2>Filters</h2>
          <label className="view-filter">
            <input type="checkbox" checked={filterByView} onChange={(event) => setFilterByView(event.target.checked)} />
            Filter by map view
          </label>
          <p className="help">{inViewItems.length} pins in map view · {visible.length} of {items.length} shown</p>
          {filters.contributor && (
            <p className="help">
              Contributor: {filters.contributor}{" "}
              <button className="ghost" onClick={() => setFilters((f) => ({ ...f, contributor: null }))}>Clear</button>
            </p>
          )}
          {filters.collection && (
            <p className="help">
              Collection: {filters.collection}{" "}
              <button className="ghost" onClick={() => setFilters((f) => ({ ...f, collection: null }))}>Clear</button>
            </p>
          )}
          <label>Category</label>
          <div className="chip-row">
            {CATEGORIES.map((category) => (
              <button key={category.id} type="button" className={`chip keyword-chip ${filters.categories.includes(category.id) ? "on" : ""}`} style={{ ["--keyword" as string]: CATEGORY_COLORS[category.id] }} onClick={() => setFilters((f) => ({ ...f, categories: toggle(f.categories, category.id) }))}>{category.label} ({countInView(inViewItems, (item) => item.category === category.id)})</button>
            ))}
          </div>
          <label>Subject tags</label>
          <div className="chip-row">
            {SUBJECT_TAGS.map((tag) => (
              <button key={tag} type="button" className={`chip keyword-chip ${filters.tags.includes(tag) ? "on" : ""}`} style={{ ["--keyword" as string]: SUBJECT_TAG_COLORS[tag] }} onClick={() => setFilters((f) => ({ ...f, tags: toggle(f.tags, tag) }))}>{tag} ({countInView(inViewItems, (item) => item.subject_tags.includes(tag))})</button>
            ))}
          </div>
          <label>Stories</label>
          <div className="chip-row">
            <button type="button" className={`chip substack-chip ${filters.sources.includes("substack") ? "on" : ""}`} onClick={() => toggleStorySource("substack")}>
              Substack ({items.filter(isSubstackStory).length})
            </button>
            <button type="button" className={`chip x-chip ${filters.sources.includes("articles") ? "on" : ""}`} onClick={() => toggleStorySource("articles")}>
              X Articles ({items.filter(isArticleStory).length})
            </button>
            <button type="button" className={`chip ${filters.sources.includes("books") ? "on" : ""}`} onClick={() => toggleStorySource("books")}>
              Books ({items.filter(isBookItem).length})
            </button>
          </div>
          <label>Media type</label>
          <div className="chip-row">
            {["photo", "film_clip", "film_still", "story"].map((tag) => (
              <button key={tag} type="button" className={`chip keyword-chip ${filters.media.includes(tag) ? "on" : ""}`} style={{ ["--keyword" as string]: MEDIA_KEYWORD_COLORS[tag] ?? "#D97706" }} onClick={() => setFilters((f) => ({ ...f, media: toggle(f.media, tag) }))}>{tag} ({countInView(inViewItems, (item) => item.media_type === tag)})</button>
            ))}
          </div>
          <label>Alteration</label>
          <div className="chip-row">
            {["unedited_scan", "restored", "ai_upscaled"].map((tag) => (
              <button key={tag} className={pillClass(filters.alteration.includes(tag), countInView(inViewItems, (item) => item.alteration_flag === tag))} onClick={() => setFilters((f) => ({ ...f, alteration: toggle(f.alteration, tag) }))}>{tag} ({countInView(inViewItems, (item) => item.alteration_flag === tag)})</button>
            ))}
          </div>
          <label>Verification</label>
          <div className="chip-row">
            {Object.keys(STATUS_LABEL).map((tag) => (
              <button key={tag} className={pillClass(filters.status.includes(tag), countInView(inViewItems, (item) => item.verification_status === tag))} onClick={() => setFilters((f) => ({ ...f, status: toggle(f.status, tag) }))}>{STATUS_LABEL[tag]} ({countInView(inViewItems, (item) => item.verification_status === tag)})</button>
            ))}
          </div>
          <label>Pins in this view</label>
          <ul className="pin-list">
            {visible.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => {
                  if (isStoryMapItem(item)) window.location.href = `/stories/${encodeURIComponent(item.id)}`;
                  else setSelectedId(item.id);
                }}>{item.title}</button>
                {isStoryMapItem(item) && <a className="story-read" href={`/stories/${encodeURIComponent(item.id)}`}>{storyReadLabel(item)}</a>}
              </li>
            ))}
          </ul>
        </aside>
      )}

      {(guideMode === "gis" || guideMode === "all") && world === "earth" && nlcdAvailable && !phone && !nlcdCollapsed && (
        <div className="nlcd-panel">
          <button type="button" className="panel-collapse" onClick={() => setNlcdCollapsed(true)}>Collapse</button>
          <NlcdControls
            enabled={nlcdEnabled}
            year={nlcdYear}
            opacity={nlcdOpacity}
            compare={nlcdCompare}
            yearLeft={nlcdYearLeft}
            yearRight={nlcdYearRight}
            swipeOn={nlcdSwipeOn}
            abSide={nlcdAbSide}
            onEnabled={setNlcdEnabled}
            onYear={setNlcdYear}
            onOpacity={setNlcdOpacity}
            onCompare={(value) => {
              setNlcdCompare(value);
              if (value) setNlcdSwipeOn(true);
            }}
            onYearLeft={setNlcdYearLeft}
            onYearRight={setNlcdYearRight}
            onSwipeOn={setNlcdSwipeOn}
            onFlip={() => {
              setNlcdSwipeOn(false);
              setNlcdAbSide((side) => (side === "left" ? "right" : "left"));
            }}
          />
        </div>
      )}

      {null}

      {showArchiveLegend && !legendCollapsed && (
        <div className="legend" aria-label="Map Key">
          <strong className="legend-title">Map Key</strong>
          <span><i className="swatch" style={{ background: "#0f7a4d" }} /> Exact</span>
          <span><i className="swatch" style={{ background: "#1d5f9a" }} /> Community</span>
          <span><i className="swatch" style={{ background: "#b7791f" }} /> Candidate</span>
          <span><i className="swatch" style={{ background: "#6d4aa8" }} /> Unplaced / local</span>
          <button type="button" className="panel-collapse" title="Hide the pin legend" onClick={() => setLegendCollapsed(true)}>Collapse</button>
        </div>
      )}
      {showArchiveLegend && legendCollapsed && !phone && (
        <button type="button" className="restore-chip restore-legend" onClick={() => setLegendCollapsed(false)}>Legend</button>
      )}

      <div className={`timeline ${timelineOpen ? "" : "is-collapsed"}`} hidden={guideMode === "studio" && guideStepsOpen}>
        {timelineOpen && (
          <div className="dual-range" aria-label="Timeline years">
            <div className="dual-range-track">
              <i
                className="timeline-range-fill"
                aria-hidden="true"
                style={{
                  left: `calc(8px + ${(filters.yearStart - 1826) / Math.max(1, NOW - 1826)} * (100% - 16px))`,
                  width: `calc(${(filters.yearEnd - filters.yearStart) / Math.max(1, NOW - 1826)} * (100% - 16px))`,
                }}
              />
              <div className="timeline-ticks" aria-hidden="true">
                {timelineTicks.map((tick) => (
                  <i
                    key={`tick-${tick.year}`}
                    className={`timeline-tick ${tick.major ? "major" : "minor"}`}
                    style={{ left: tick.left }}
                  />
                ))}
              </div>
              <input type="range" min={1826} max={NOW} value={filters.yearStart} aria-label="Start year" title="Drag to set the earliest year" onChange={(e) => setFilters((f) => ({ ...f, yearStart: Math.min(Number(e.target.value), f.yearEnd) }))} />
              <input type="range" min={1826} max={NOW} value={filters.yearEnd} aria-label="End year" title="Drag to set the latest year" onChange={(e) => setFilters((f) => ({ ...f, yearEnd: Math.max(Number(e.target.value), f.yearStart) }))} />
              {timelineTicks.filter((tick) => tick.major).map((tick) => (
                <button
                  key={`label-${tick.year}`}
                  type="button"
                  className={`timeline-tick-label ${tick.year % 50 === 0 ? "half" : "quarter"}`}
                  style={{ left: tick.left }}
                  onClick={() => setFilters((current) => ({
                    ...current,
                    yearEnd: tick.year,
                    yearStart: Math.min(current.yearStart, tick.year),
                  }))}
                >
                  {tick.year}
                </button>
              ))}
            </div>
          </div>
        )}
        <button
          type="button"
          className="timeline-handle"
          title="Show or hide the year timeline"
          onClick={() => setTimelineOpen((value) => !value)}
        >
          {filters.yearStart} — {filters.yearEnd} · {inViewItems.length} {inViewItems.length === 1 ? "pin" : "pins"}
        </button>
        {hiddenByYear.total > 0 && (
          <button
            type="button"
            className="timeline-hidden-pill"
            onClick={() => setFilters((current) => ({ ...current, yearStart: 1826, yearEnd: NOW }))}
          >
            {hiddenByYear.newer > 0 ? `${hiddenByYear.newer} newer pins hidden` : `${hiddenByYear.total} pins hidden`} · Reset to All Years
          </button>
        )}
      </div>

      {selected && drawerCollapsed && !phone && (
        <button type="button" className="restore-chip restore-drawer" onClick={() => setDrawerCollapsed(false)}>Photo info</button>
      )}

      {selected && !drawerCollapsed && guideMode !== "songs" && (
        <aside
          className="drawer"
          onTouchStart={(event) => { sheetDragY.current = event.touches[0]?.clientY ?? null; }}
          onTouchEnd={(event) => {
            if (!phone || sheetDragY.current == null) return;
            const delta = (event.changedTouches[0]?.clientY ?? sheetDragY.current) - sheetDragY.current;
            sheetDragY.current = null;
            if (delta > 70) setSelectedId(null);
          }}
        >
          <div className="sheet-handle" aria-hidden="true" />
          {isStoryMapItem(selected) && (
            <p><a className="primary story-read" href={`/stories/${encodeURIComponent(selected.id)}`}>{storyReadLabel(selected)}</a></p>
          )}
          <div className="drawer-actions">
            <button className="ghost" onClick={() => setSelectedId(null)}>Close</button>
            {!phone && <button className="ghost" onClick={() => setDrawerCollapsed(true)}>Collapse</button>}
            <button className="ghost" onClick={() => toggleItemBookmark(selected)}>{savedItems.some((row) => row.item_id === selected.id) ? "Saved" : "Bookmark"}</button>
            {isStoryMapItem(selected) && <a className="primary" href={`/stories/${encodeURIComponent(selected.id)}`}>{storyReadLabel(selected)}</a>}
            {selected.lat !== null && selected.lon !== null && (
              <button className={isStoryMapItem(selected) ? "ghost" : "primary"} onClick={zoomToSelected}>{phone ? "Zoom in" : "Zoom to location"}</button>
            )}
          </div>
          <h2>{selected.title}</h2>
          <div className="pin-pills">
            {selected.matterport_url && (
              <a className="matterport-pill" href={selected.matterport_url} target="_blank" rel="noopener noreferrer" title="Open 3D walkthrough in Matterport">
                <MatterportMark />
                Open in Matterport ↗
              </a>
            )}
            <button
              type="button"
              className="ask-grok-pill ask-grok-inline"
              title="Ask Grok about this pin"
              onClick={() => window.open(`https://grok.com/?q=${encodeURIComponent(`Tell me about ${selected.title}`)}`, "_blank", "noopener,noreferrer")}
            >
              <GrokMark />
              Ask Grok
            </button>
          </div>
          {isSubstackStory(selected) && <SourceBadge kind="substack" />}
          {isArticleStory(selected) && <SourceBadge kind="x" />}
          {isBookItem(selected) && <SourceBadge kind="book" />}
          {selected.culture_kind === "song" && <SourceBadge kind="youtube" />}
          {(selected.media_type === "story" || selected.culture_kind === "story") && (
            <article className="story-reader">
              <p className="help">Story Reader</p>
              {isStoryMapItem(selected) && <p><a className="primary story-read" href={`/stories/${encodeURIComponent(selected.id)}`}>{storyReadLabel(selected)}</a></p>}
              {selected.source_url && <p><a href={selected.source_url} target="_blank" rel="noreferrer">{storySourceLabel(selected)}</a></p>}
              <p><strong>{selected.contributor_name}</strong>{selected.contributor_handle ? ` · ${selected.contributor_handle}` : ""}</p>
              <p className="help">{selected.date_label || selected.capture_date || "Date unknown"}</p>
              {storyText(selected).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
              {selected.related_places.length > 0 && (
                <ul className="place-list">
                  {selected.related_places.map((place) => (
                    <li key={`${place.name}-${place.lat}-${place.lng}`}>
                      <button type="button" className="ghost" onClick={() => { setLinkedPlace(place); setFocus({ center: [place.lng, place.lat], zoom: 14, nonce: Date.now() }); }}>
                        {place.name}{confidenceLabel(place) ? ` · ${confidenceLabel(place)}` : ""}
                      </button>
                      {place.note && <p className="help">{place.note}</p>}
                    </li>
                  ))}
                </ul>
              )}
              {selected.source_url && <p><a href={selected.source_url} target="_blank" rel="noreferrer">{storySourceLabel(selected)}</a></p>}
            </article>
          )}
          {selected.gutenberg_url && <p><a href={selected.gutenberg_url} target="_blank" rel="noreferrer">Read on Project Gutenberg</a></p>}
          {(selected.culture_kind === "song" || selected.youtube_id) && selected.place_cues.length > 0 && (
            <ul className="place-list">
              {selected.place_cues.map((cue) => (
                <li key={`${cue.at}-${cue.label}`}>
                  <button type="button" className="ghost" onClick={() => {
                    songPlayerRef.current?.playClip(cue);
                    setFocus({ center: [cue.lng, cue.lat], zoom: 8, pitch: 35, bearing: 12, nonce: Date.now() });
                  }}>
                    {formatCueLabel(cue.at)} — {cue.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {selected.then_image_url && selected.now_image_url && (
            <button type="button" className="primary" onClick={() => setLightboxOpen(true)}>Then & Now</button>
          )}
          <div className="drawer-actions">
            <button type="button" className={detailTab === "info" ? "primary" : "ghost"} onClick={() => setDetailTab("info")}>Pin info</button>
            {selected.matterport_url && (
              <button type="button" className={detailTab === "walkthrough" ? "primary" : "ghost"} onClick={() => setDetailTab("walkthrough")}>3D Walkthrough</button>
            )}
            <button type="button" className={detailTab === "grok" ? "primary" : "ghost"} onClick={() => setDetailTab("grok")}>Grok</button>
          </div>
          {detailTab === "grok" && (
            <GrokLookup
              title={selected.title}
              era={selected.date_label || selected.capture_date || ""}
              place={selected.related_places[0]?.name || selected.title}
            />
          )}
          {detailTab === "walkthrough" && selected.matterport_url && (
            <div className="matterport-panel">
              <iframe
                src={selected.matterport_url}
                title={`${selected.title} 3D walkthrough`}
                allow="xr-spatial-tracking; fullscreen"
                allowFullScreen
              />
              <div className="drawer-actions">
                <button type="button" className="primary" onClick={() => setMatterportFull(true)}>Fullscreen</button>
                <a className="matterport-pill" href={selected.matterport_url} target="_blank" rel="noopener noreferrer" title="Open 3D walkthrough in Matterport">
                  <MatterportMark />
                  Open in Matterport ↗
                </a>
              </div>
            </div>
          )}
          {selected.portal_world && selected.portal_world !== selected.world && (
            <button
              type="button"
              className="primary portal-launch"
              onClick={() => switchWorld(parseWorld(selected.portal_world, "earth"), selected.portal_lat !== null && selected.portal_lon !== null ? { center: [selected.portal_lon, selected.portal_lat], zoom: selected.portal_world === "earth" ? 16.2 : 4 } : undefined)}
            >
              {selected.portal_world === "earth" ? "View on Earth →" : `Launch to ${worldLabel(selected.portal_world)} →`}
            </button>
          )}
          {selected.world !== "earth" && (
            <button type="button" className="ghost portal-launch" onClick={() => switchWorld("earth", { center: [SUNSPOT_BYWAY.center[0], SUNSPOT_BYWAY.center[1]], zoom: SUNSPOT_BYWAY.zoom })}>
              Return to Earth / Sunspot Byway
            </button>
          )}
          {selected.media_type !== "story" && selected.culture_kind !== "story" && selected.description && <p className="help">{selected.description}</p>}
          {selected.media_type !== "story" && selected.culture_kind !== "story" && selected.excerpt && <p className="help">{selected.excerpt}</p>}
          {selected.media_type !== "story" && selected.culture_kind !== "story" && selected.related_places.length > 0 && (
            <ul className="place-list">
              {selected.related_places.map((place) => (
                <li key={`${place.name}-${place.lat}-${place.lng}`}>
                  <button type="button" className="ghost" onClick={() => { setLinkedPlace(place); setFocus({ center: [place.lng, place.lat], zoom: 10, nonce: Date.now() }); }}>
                    {place.name}{confidenceLabel(place) ? ` · ${confidenceLabel(place)}` : ""}
                  </button>
                  {place.note && <p className="help">{place.note}</p>}
                  {place.snippet && place.snippet !== place.note && <p className="help">{place.snippet}</p>}
                </li>
              ))}
            </ul>
          )}
          <div className="credit">{pinCreditLine(selected)}</div>
          {selected.video_url ? (
            <>
              <ArchiveVideo
                item={selected}
                onProgress={(progress) => {
                  if (!selected.route_coords) return;
                  setRoutePlayback(progress === null ? null : { id: selected.id, progress });
                }}
              />
              <button type="button" className="video-enlarge" onClick={() => setLightboxOpen(true)}>Click to enlarge</button>
            </>
          ) : selected.embed_url ? (
            <iframe src={selected.embed_url} title={selected.title} allow="fullscreen" />
          ) : selected.image_url ? (
            <button type="button" className="photo-enlarge" onClick={() => setLightboxOpen(true)}>
              <img src={selected.image_url} alt={selected.title} />
              <span className="photo-enlarge-cue">Click to enlarge</span>
            </button>
          ) : null}
          <dl className="meta">
            <dt>Date</dt><dd>{selected.date_label || selected.capture_date}{selected.capture_date_end ? ` – ${selected.capture_date_end}` : ""} ({selected.date_precision})</dd>
            {itemLocation(selected) && (<><dt>Location</dt><dd>{itemLocation(selected)}</dd></>)}
            <dt>World</dt><dd>{worldLabel(selected.world)}</dd>
            <dt>Coordinates</dt><dd>{formatWorldCoords(selected.world, selected.lat, selected.lon)}</dd>
            <dt>Accuracy</dt><dd>{selected.spatial_accuracy_m ? `±${selected.spatial_accuracy_m} m` : "—"}</dd>
            <dt>Heading</dt><dd>{selected.camera_heading_deg !== null ? `${selected.camera_heading_deg}°` : "—"}</dd>
            <dt>Field of view</dt><dd>{selected.fov_deg !== null ? `${selected.fov_deg}°` : "—"}</dd>
            <dt>Format</dt><dd>{selected.original_format ?? "—"}</dd>
            <dt>Category</dt><dd>{selected.category ? CATEGORY_LABELS[selected.category] ?? selected.category : "—"}</dd>
            <dt>Keywords</dt><dd>{selected.subject_tags.length ? <span className="chip-row keyword-card-tags">{selected.subject_tags.map((tag) => <span key={tag} className="chip keyword-chip" style={{ ["--keyword" as string]: SUBJECT_TAG_COLORS[tag as keyof typeof SUBJECT_TAG_COLORS] ?? "#D97706" }}>{tag}</span>)}</span> : "—"}</dd>
            <dt>Media</dt><dd>{mediaTypeLabel(selected.media_type)}</dd>
            <dt>Alteration</dt><dd>{selected.alteration_flag}</dd>
            <dt>Status</dt><dd>{STATUS_LABEL[selected.verification_status]}</dd>
            <dt>License</dt><dd>{LICENSE_LABELS[selected.license]}</dd>
            <dt>Provenance</dt><dd>{selected.provenance}</dd>
            {selected.evidence_notes && (<><dt>Source notes</dt><dd>{selected.evidence_notes}</dd></>)}
          </dl>
          {selected.source_url && <p><a href={selected.source_url} target="_blank" rel="noreferrer">Source record</a></p>}
          {links && (selected.world || "earth") === "earth" && (
            <div className="compare-row">
              <a className="primary" href={links.street} target="_blank" rel="noreferrer">Compare Now: Street View</a>
              <a className="ghost" href={links.sat} target="_blank" rel="noreferrer">Satellite</a>
              <a className="ghost" href={links.earth} target="_blank" rel="noreferrer">Google Earth 3D</a>
            </div>
          )}
          <div className="audit">
            <h2>Community verification</h2>
            <ul>
              {(detail?.verifications ?? []).map((entry) => (
                <li key={entry.id}><strong>{entry.action}</strong> — {entry.note || "No note"}</li>
              ))}
            </ul>
            <textarea value={verifyNote} onChange={(e) => setVerifyNote(e.target.value)} placeholder="Evidence note" rows={3} style={{ width: "100%" }} />
            <div className="grid-2">
              <input placeholder="Suggested lat" value={suggestLat} onChange={(e) => setSuggestLat(e.target.value)} />
              <input placeholder="Suggested lon" value={suggestLon} onChange={(e) => setSuggestLon(e.target.value)} />
            </div>
            <input placeholder="Suggested heading" value={suggestHeading} onChange={(e) => setSuggestHeading(e.target.value)} style={{ width: "100%", marginTop: 6 }} />
            <div className="row">
              <button onClick={() => sendVerification("confirm")}>Confirm</button>
              <button onClick={() => sendVerification("adjust")}>Adjust</button>
              <button onClick={() => sendVerification("dispute")}>Dispute</button>
            </div>
          </div>
          <div className="audit">
            <h2>Report / Copyright Takedown</h2>
            <textarea value={takedownNote} onChange={(e) => setTakedownNote(e.target.value)} placeholder="Describe the rights concern" rows={3} style={{ width: "100%" }} />
            <button className="danger" onClick={sendTakedown}>Report / Copyright Takedown</button>
          </div>
        </aside>
      )}

      {matterportFull && selected?.matterport_url && (
        <div className="lightbox matterport-full" role="dialog" aria-modal="true" aria-label="Matterport walkthrough">
          <button type="button" className="lightbox-close" aria-label="Close walkthrough" onClick={() => setMatterportFull(false)}>×</button>
          <iframe src={selected.matterport_url} title={`${selected.title} fullscreen walkthrough`} allow="xr-spatial-tracking; fullscreen" allowFullScreen />
        </div>
      )}

      {lightboxOpen && (selected?.image_url || selected?.video_url || (selected?.then_image_url && selected?.now_image_url)) && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            className="lightbox-close"
            aria-label="Close enlarged photo"
            onClick={() => setLightboxOpen(false)}
          >
            ×
          </button>
          <figure className="lightbox-figure" onClick={(event) => event.stopPropagation()}>
            {!selected.video_url && (
              <div className="lightbox-zoom" onClick={(event) => event.stopPropagation()}>
                <button type="button" onClick={() => setPhotoZoom((zoom) => Math.max(1, Number((zoom - 0.5).toFixed(1))))} aria-label="Zoom photo out">−</button>
                <button type="button" onClick={() => setPhotoZoom((zoom) => Math.min(6, Number((zoom + 0.5).toFixed(1))))} aria-label="Zoom photo in">+</button>
                <button type="button" onClick={() => { setPhotoZoom(1); setPhotoPan({ x: 0, y: 0 }); }}>Reset</button>
                <span>{photoZoom.toFixed(1)}×</span>
              </div>
            )}
            <div
              className="lightbox-stage"
              onWheel={(event) => {
                if (selected.video_url) return;
                event.preventDefault();
                const next = Math.min(6, Math.max(1, Number((photoZoom + (event.deltaY < 0 ? 0.25 : -0.25)).toFixed(2))));
                setPhotoZoom(next);
                if (next === 1) setPhotoPan({ x: 0, y: 0 });
              }}
              onDoubleClick={() => {
                if (selected.video_url) return;
                setPhotoZoom((zoom) => (zoom === 1 ? 2.5 : 1));
                setPhotoPan({ x: 0, y: 0 });
              }}
              onPointerDown={(event) => {
                if (photoZoom <= 1 || selected.video_url) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                photoDrag.current = { x: event.clientX, y: event.clientY, panX: photoPan.x, panY: photoPan.y };
              }}
              onPointerMove={(event) => {
                if (!photoDrag.current) return;
                setPhotoPan({
                  x: photoDrag.current.panX + (event.clientX - photoDrag.current.x),
                  y: photoDrag.current.panY + (event.clientY - photoDrag.current.y),
                });
              }}
              onPointerUp={() => { photoDrag.current = null; }}
              onTouchStart={(event) => {
                if (event.touches.length === 2) {
                  const dx = event.touches[0].clientX - event.touches[1].clientX;
                  const dy = event.touches[0].clientY - event.touches[1].clientY;
                  pinchStart.current = { distance: Math.hypot(dx, dy), zoom: photoZoom };
                }
              }}
              onTouchMove={(event) => {
                if (event.touches.length !== 2 || !pinchStart.current) return;
                const dx = event.touches[0].clientX - event.touches[1].clientX;
                const dy = event.touches[0].clientY - event.touches[1].clientY;
                const next = Math.min(6, Math.max(1, pinchStart.current.zoom * (Math.hypot(dx, dy) / pinchStart.current.distance)));
                setPhotoZoom(Number(next.toFixed(2)));
              }}
              onTouchEnd={() => { pinchStart.current = null; }}
            >
              {selected.video_url ? (
                <ArchiveVideo
                  item={selected}
                  onProgress={(progress) => {
                    if (!selected.route_coords) return;
                    setRoutePlayback(progress === null ? null : { id: selected.id, progress });
                  }}
                />
              ) : selected.then_image_url && selected.now_image_url ? (
                <ThenNowSlider thenSrc={selected.then_image_url} nowSrc={selected.now_image_url} thenLabel={selected.then_label || "Then"} nowLabel={selected.now_label || "Now"} />
              ) : selected.image_url ? (
                <img
                  src={selected.image_url}
                  alt={selected.title}
                  draggable={false}
                  style={{
                    transform: `translate(${photoPan.x}px, ${photoPan.y}px) scale(${photoZoom})`,
                    cursor: photoZoom > 1 ? "grab" : "zoom-in",
                  }}
                />
              ) : null}
            </div>
            <figcaption>
              <strong>{selected.title}</strong>
              <span>{selected.date_label || selected.capture_date || "Date unknown"}</span>
              <span>
                {selected.lat !== null && selected.lon !== null
                  ? `${selected.lat.toFixed(5)}, ${selected.lon.toFixed(5)}`
                  : "Location unplaced"}
                {selected.collection_name ? ` · ${selected.collection_name}` : ""}
              </span>
              <span>
                {archiveCredit(selected)} · {LICENSE_LABELS[selected.license]}
              </span>
            </figcaption>
          </figure>
        </div>
      )}

      {nowPlaying && guideMode !== "songs" && (
        <SongPlayer
          ref={songPlayerRef}
          track={nowPlaying}
          onCue={(cue) => setFocus({ center: [cue.lng, cue.lat], zoom: 8, pitch: 35, bearing: 12, nonce: Date.now() })}
          onClose={() => setNowPlaying(null)}
        />
      )}

      {!cleanMap && pass4Panel === "culture" && (
        <CultureDrawer
          items={items}
          onOpen={(item) => {
            setSelectedId(item.id);
            setPass4Panel(null);
            setDrawerCollapsed(false);
            if (item.lat !== null && item.lon !== null) setFocus({ center: [item.lon, item.lat], zoom: 6, nonce: Date.now() });
          }}
          onSongsMode={() => setSongsMode(true)}
        />
      )}
      {!cleanMap && pass4Panel === "supply" && (
        <SupplyStepper items={supplyItems} index={supplyIndex} onIndex={(index) => {
          setSupplyIndex(index);
          const item = supplyItems[index];
          if (item?.lat !== null && item?.lon !== null && item) setFocus({ center: [item.lon, item.lat], zoom: index === 1 ? 2.1 : 4.2, pitch: 30, nonce: Date.now() });
        }} />
      )}
      {!cleanMap && pass4Panel === "maps" && (guideMode === "gis" || guideMode === "all") && (
        <HistoricPanel
          htmcOn={htmcOn}
          htmcYear={htmcYear}
          htmcOpacity={htmcOpacity}
          ohmOn={ohmOn}
          ohmYear={ohmYear}
          iiifUrl={iiifUrl}
          iiifOpacity={iiifOpacity}
          onHtmcOn={(value) => { setHtmcOn(value); if (value) setFocus({ center: [-80.58828, 41.05592], zoom: 12.2, nonce: Date.now() }); }}
          onHtmcYear={setHtmcYear}
          onHtmcOpacity={setHtmcOpacity}
          onOhmOn={setOhmOn}
          onOhmYear={setOhmYear}
          onIiifUrl={(value) => { setIiifUrl(value); if (value) setFocus({ center: [-73.98, 40.75], zoom: 13, pitch: 0, nonce: Date.now() }); }}
          onIiifOpacity={setIiifOpacity}
          lidarOn={lidarOn}
          lidarFunction={lidarFunction}
          lidarOpacity={lidarOpacity}
          lidarSwipe={lidarSwipe}
          onLidarOn={(value) => {
            setLidarOn(value);
            if (value) setFocus({ center: [-105.7427, 32.95766], zoom: 14.2, nonce: Date.now() });
          }}
          onLidarFunction={setLidarFunction}
          onLidarOpacity={setLidarOpacity}
          onLidarSwipe={setLidarSwipe}
          onClose={() => setPass4Panel(null)}
        />
      )}
      {!cleanMap && pass4Panel === "tours" && !tour && <TourPicker onPick={(next) => { setTour(next); setTourStop(0); setTourPlaying(true); }} />}
      {!cleanMap && tour && (
        <TourPlayer tour={tour} stopIndex={tourStop} playing={tourPlaying} onStop={setTourStop} onPlaying={setTourPlaying} onClose={() => { setTour(null); setTourPlaying(false); }} />
      )}
      {null}

      {shareOpen && (
        <ShareModal
          link={exactAngleLink()}
          embed={`<iframe src="${exactAngleLink()}" title="Historical Earth Archive" width="800" height="600" loading="lazy"></iframe>`}
          onClose={() => setShareOpen(false)}
        />
      )}
      {printOpen && (
        <PrintModal
          title="Historical Earth Archive"
          subtitle="From Street Corners to Deep Sky"
          legend={["Exact", "Community", "Candidate", "Unplaced / local", htmcOn ? `USGS HTMC as of ${htmcYear}` : "Basemap", ohmOn ? `OpenHistoricalMap ${ohmYear}` : ""].filter(Boolean)}
          meta={`${mapView ? `${mapView.lat.toFixed(4)}, ${mapView.lng.toFixed(4)} · z${mapView.zoom.toFixed(1)} · pitch ${mapView.pitch.toFixed(0)} · bearing ${mapView.bearing.toFixed(0)}` : ""} · ${filters.yearStart}–${filters.yearEnd}`}
          onClose={() => setPrintOpen(false)}
        />
      )}

      {cleanMap && (
        <div className="clean-map-strip" role="toolbar" aria-label="Clean Map controls">
          <button type="button" onClick={exitCleanMap}>Show all</button>
          <button
            type="button"
            className={!toolbarCollapsed || layersOpen ? "active" : ""}
            aria-pressed={!toolbarCollapsed || layersOpen}
            onClick={() => {
              const open = toolbarCollapsed && !layersOpen;
              setToolbarCollapsed(!open);
              setLayersOpen(phone ? open : false);
            }}
          >Tools</button>
          <button
            type="button"
            className={filtersOpen && !filtersCollapsed ? "active" : ""}
            aria-pressed={filtersOpen && !filtersCollapsed}
            onClick={() => {
              const open = !(filtersOpen && !filtersCollapsed);
              setFiltersOpen(open);
              setFiltersCollapsed(!open);
            }}
          >Filters</button>
          <button
            type="button"
            className={timelineOpen ? "active" : ""}
            aria-pressed={timelineOpen}
            onClick={() => setTimelineOpen((value) => !value)}
          >Timeline</button>
          <button
            type="button"
            className={(phone ? layersOpen : !nlcdCollapsed) ? "active" : ""}
            aria-pressed={phone ? layersOpen : !nlcdCollapsed}
            onClick={() => {
              if (phone) setLayersOpen((value) => !value);
              else setNlcdCollapsed((value) => !value);
            }}
          >Land Cover</button>
          <button
            type="button"
            className={!legendCollapsed ? "active" : ""}
            aria-pressed={!legendCollapsed}
            onClick={() => setLegendCollapsed((value) => !value)}
          >Legend</button>
          <button
            type="button"
            className={selectedId && !drawerCollapsed ? "active" : ""}
            aria-pressed={Boolean(selectedId && !drawerCollapsed)}
            onClick={() => { if (selectedId) setDrawerCollapsed((value) => !value); }}
          >Info</button>
        </div>
      )}

      {modal && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className={`modal ${modal === "guide" || modal === "gis" ? "wide" : ""}`} onClick={(e) => e.stopPropagation()}>
            <button className="ghost modal-close" onClick={closeModal}>Close</button>
            {modal === "contribute" && (
              <>
                <h2>Contribute Photo / Film / Story</h2>
                {error && <p className="error">{error}</p>}
                {message && <p className="ok">{message}</p>}
                <div className="row">
                  <button className={contributeMode === "single" ? "primary" : ""} onClick={() => setContributeMode("single")}>Single item</button>
                  <button className={contributeMode === "batch" ? "primary" : ""} onClick={() => setContributeMode("batch")}>Batch GeoJSON</button>
                </div>
                {contributeMode === "single" ? (
                  <form onSubmit={submitSingle}>
                    <div className="field"><label>Title</label><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
                    <div className="grid-2">
                      <div className="field"><label>Public credit name</label><input value={form.contributor_name} onChange={(e) => setForm({ ...form, contributor_name: e.target.value })} required /></div>
                      <div className="field"><label>Handle or https link</label><input value={form.contributor_handle} onChange={(e) => setForm({ ...form, contributor_handle: e.target.value })} /></div>
                    </div>
                    <div className="field"><label>Collection name</label><input value={form.collection_name} onChange={(e) => setForm({ ...form, collection_name: e.target.value })} /></div>
                    <div className="field"><label>World</label>
                      <select value={form.world} onChange={(e) => setForm({ ...form, world: e.target.value })}>
                        {[...PRIMARY_WORLDS, ...MORE_WORLDS].map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                      </select>
                    </div>
                    <div className="field"><label>Category</label>
                      <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                        {CATEGORIES.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}
                      </select>
                    </div>
                    <div className="grid-2">
                      <div className="field"><label>Latitude</label><input value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} /></div>
                      <div className="field"><label>Longitude</label><input value={form.lon} onChange={(e) => setForm({ ...form, lon: e.target.value })} /></div>
                    </div>
                    <button type="button" onClick={() => { setDrawingRoute(false); setPlacing(true); }}>{placing ? "Click the map to place the pin" : "Click map to place pin"}</button>
                    <div className="grid-2">
                      <div className="field"><label>Accuracy ± meters</label><input value={form.spatial_accuracy_m} onChange={(e) => setForm({ ...form, spatial_accuracy_m: e.target.value })} /></div>
                      <div className="field"><label>Camera heading 0–359</label><input value={form.camera_heading_deg} onChange={(e) => setForm({ ...form, camera_heading_deg: e.target.value })} /></div>
                    </div>
                    <div className="grid-2">
                      <div className="field"><label>Capture date</label><input value={form.capture_date} onChange={(e) => setForm({ ...form, capture_date: e.target.value })} placeholder="1941-08-13 or 1941" required /></div>
                      <div className="field"><label>End date</label><input value={form.capture_date_end} onChange={(e) => setForm({ ...form, capture_date_end: e.target.value })} /></div>
                    </div>
                    <div className="grid-2">
                      <div className="field"><label>Date precision</label>
                        <select value={form.date_precision} onChange={(e) => setForm({ ...form, date_precision: e.target.value })}>
                          {["day", "month", "year", "decade", "circa"].map((v) => <option key={v}>{v}</option>)}
                        </select>
                      </div>
                      <div className="field"><label>Media type</label>
                        <select value={form.media_type} onChange={(e) => setForm({ ...form, media_type: e.target.value })}>
                          {["photo", "film_clip", "film_still", "story", "song", "screen", "novel", "supply"].map((v) => <option key={v} value={v}>{v === "story" ? "Story / Article" : v === "supply" ? "Where Things Are Made" : v}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="grid-2">
                      <div className="field"><label>Original format</label>
                        <select value={form.original_format} onChange={(e) => setForm({ ...form, original_format: e.target.value })}>
                          {["8mm", "16mm", "35mm", "glass_plate", "print", "slide"].map((v) => <option key={v}>{v}</option>)}
                        </select>
                      </div>
                      <div className="field"><label>Alteration</label>
                        <select value={form.alteration_flag} onChange={(e) => setForm({ ...form, alteration_flag: e.target.value })}>
                          {["unedited_scan", "restored", "ai_upscaled"].map((v) => <option key={v}>{v}</option>)}
                        </select>
                      </div>
                    </div>
                    <label>Subject tags</label>
                    <div className="chip-row">
                      {SUBJECT_TAGS.map((tag) => (
                        <button type="button" key={tag} className={`chip keyword-chip ${form.tags.includes(tag) ? "on" : ""}`} style={{ ["--keyword" as string]: SUBJECT_TAG_COLORS[tag] }} onClick={() => setForm({ ...form, tags: toggle(form.tags, tag) })}>{tag}</button>
                      ))}
                    </div>
                    <div className="field"><label>Upload still (JPEG/PNG/WebP, max 2 MB)</label><input key={`still-${fileInputKey}`} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} /></div>
                    <div className="field"><label>Or public image URL</label><input value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} /></div>
                    <div className="field"><label>Internet Archive or YouTube URL</label><input value={form.embed_url} onChange={(e) => setForm({ ...form, embed_url: e.target.value })} /></div>
                    <div className="field"><label>Matterport 3D link (optional)</label><input value={form.matterport_url} onChange={(e) => setForm({ ...form, matterport_url: e.target.value })} placeholder="https://my.matterport.com/show/?m=… or space id" /></div>
                    {(form.media_type === "song" || form.media_type === "screen") && (
                      <div className="field"><label>Official YouTube video ID</label><input value={form.youtube_id} onChange={(e) => setForm({ ...form, youtube_id: e.target.value })} placeholder="w038TQyWRN8" /></div>
                    )}
                    {form.media_type === "novel" && (
                      <div className="field"><label>Project Gutenberg URL</label><input value={form.gutenberg_url} onChange={(e) => setForm({ ...form, gutenberg_url: e.target.value })} placeholder="https://www.gutenberg.org/ebooks/76" /></div>
                    )}
                    {form.media_type === "supply" && (
                      <div className="field"><label>Supply chain JSON</label><textarea value={form.supply_json} onChange={(e) => setForm({ ...form, supply_json: e.target.value })} rows={5} placeholder='{"assembly":[{"name":"Plant","role":"Final assembly","lat":41.1,"lng":-80.6,"illustrative":true}],"parts":[{"name":"Steel","role":"Steel","lat":41.5,"lng":-81.7,"illustrative":true}],"note":"Illustrative supplier nodes."}' /></div>
                    )}
                    {form.media_type === "story" && (
                      <>
                        <div className="field"><label>Excerpt / article text</label><textarea value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} rows={4} /></div>
                        <div className="row">
                          <button type="button" onClick={() => void scanStoryLocations()} disabled={scanBusy}>{scanBusy ? "Scanning locations…" : "Scan text for locations"}</button>
                        </div>
                        {scanPlaces.length > 0 && (
                          <div className="audit">
                            <h2>Verify Locations</h2>
                            <p className="help">Keep or remove each candidate, then drag pins on the preview map before Confirm & Save.</p>
                            <ul className="place-list">
                              {scanPlaces.map((place, index) => (
                                <li key={`${place.name}-${index}`}>
                                  <label>
                                    <input
                                      type="checkbox"
                                      checked={place.keep}
                                      onChange={(event) => setScanPlaces((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, keep: event.target.checked } : row))}
                                    />{" "}
                                    {place.name}
                                  </label>
                                  <p className="help">{place.snippet}</p>
                                </li>
                              ))}
                            </ul>
                            <VerifyPlaces places={scanPlaces} onChange={setScanPlaces} />
                            <button type="button" className="primary" onClick={() => {
                              const kept = scanPlaces.filter((place) => place.keep);
                              setForm((prev) => ({
                                ...prev,
                                related_places: JSON.stringify(kept.map(({ name, lat, lng, snippet }) => ({ name, lat, lng, snippet }))),
                                lat: kept[0] ? kept[0].lat.toFixed(6) : prev.lat,
                                lon: kept[0] ? kept[0].lng.toFixed(6) : prev.lon,
                              }));
                              setMessage("Locations confirmed. Submit the story when the rest of the form is ready.");
                            }}>Confirm & Save</button>
                          </div>
                        )}
                      </>
                    )}
                    {(form.media_type === "film_clip" || form.media_type === "film_still") && (
                      <>
                        <div className="field"><label>Upload MP4 (max 12 MB)</label><input key={`video-${fileInputKey}`} type="file" accept="video/mp4" onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)} /></div>
                        <div className="field"><label>Public video URL</label><input value={form.video_url} onChange={(e) => setForm({ ...form, video_url: e.target.value })} placeholder="https://…" /></div>
                        <div className="field">
                          <label>Route coordinates [[lng, lat], …]</label>
                          <textarea
                            value={form.route_coords}
                            onChange={(e) => setForm({ ...form, route_coords: e.target.value })}
                            rows={3}
                            placeholder='[[-80.67121, 41.09970], [-80.67121, 41.09986]]'
                          />
                        </div>
                        <div className="row">
                          <button type="button" className={drawingRoute ? "primary" : ""} onClick={() => { setPlacing(false); setDrawingRoute((value) => !value); setModal(null); }}>
                            {drawingRoute ? "Drawing route — click the map" : "Draw route on map"}
                          </button>
                          <button type="button" onClick={() => {
                            const points = parseRouteCoords(form.route_coords) ?? [];
                            setForm({ ...form, route_coords: points.length > 1 ? JSON.stringify(points.slice(0, -1)) : "" });
                          }}>Undo last route point</button>
                          <button type="button" onClick={() => setForm({ ...form, route_coords: "" })}>Clear route</button>
                        </div>
                        <p className="help">Film and video entries can carry an optional moving track. Draw at least two points, then reopen Contribute to submit.</p>
                      </>
                    )}
                    <div className="field"><label>Provenance</label><textarea value={form.provenance} onChange={(e) => setForm({ ...form, provenance: e.target.value })} rows={3} /></div>
                    <div className="field"><label>Evidence notes</label><textarea value={form.evidence_notes} onChange={(e) => setForm({ ...form, evidence_notes: e.target.value })} rows={2} /></div>
                    <div className="field"><label>Source URL</label><input value={form.source_url} onChange={(e) => setForm({ ...form, source_url: e.target.value })} /></div>
                    <LegalFields form={form} setForm={setForm} />
                    <button className="primary" type="submit">Submit for moderation</button>
                  </form>
                ) : (
                  <form onSubmit={submitBatch}>
                    <p className="help">Upload a GeoJSON FeatureCollection prepared by hand or with the Digitize Guide. Matching stills can be attached; each feature may also carry an image_url. Every pin still waits in the moderation queue.</p>
                    <div className="field"><label>Public credit name</label><input value={form.contributor_name} onChange={(e) => setForm({ ...form, contributor_name: e.target.value })} required /></div>
                    <div className="grid-2">
                      <div className="field"><label>Handle or https link</label><input value={form.contributor_handle} onChange={(e) => setForm({ ...form, contributor_handle: e.target.value })} /></div>
                      <div className="field"><label>Collection name</label><input value={form.collection_name} onChange={(e) => setForm({ ...form, collection_name: e.target.value })} /></div>
                    </div>
                    <div className="field"><label>GeoJSON file</label><input key={`geo-${fileInputKey}`} type="file" accept=".geojson,application/geo+json,application/json" onChange={(e) => setGeoFile(e.target.files?.[0] ?? null)} /></div>
                    <div className="field"><label>Matching stills</label><input key={`stills-${fileInputKey}`} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => setStillFiles(e.target.files)} /></div>
                    <LegalFields form={form} setForm={setForm} />
                    <button className="primary" type="submit">Submit batch for moderation</button>
                  </form>
                )}
              </>
            )}

            {modal === "guide" && (
              <>
                <a className="ltk-brand ltk-brand-light" href="https://www.ltkgisconsulting.com/" target="_blank" rel="noopener noreferrer" title="LTK GIS Consulting LLC">
                  <span>By</span>
                  <img src="/images/ltk-logo.svg" alt="LTK GIS Consulting LLC" />
                </a>
                <h2>Digitize & Geolocate with Grok Bot / AI</h2>
                <p className="help">A practical path from a shoebox print or home movie to a legally attested archive pin. The import schema is versioned so newer vision models can fill the same package without changing the app.</p>
                <ol className="steps">
                  <li><strong>Prints and slides.</strong> Scan at 600 dpi or higher as an unedited master TIFF or high-quality JPEG. Do not overwrite that master with cleanup, colorization, or AI upscaling. Save any restored copy as a separate file and label it restored or ai_upscaled.</li>
                  <li><strong>8mm, Super 8, and 16mm.</strong> Use a film scanner or a reputable transfer service. Keep the raw transfer. Note reel number, camera original format, and any splices. Extract landmark stills from stable frames, not motion-blurred transitions.</li>
                  <li><strong>VHS and other tape.</strong> Capture the tape once to a lossless or high-bitrate master. Do not use a restored YouTube rip as the archival file. Pull stills from the master.</li>
                  <li><strong>What to record.</strong> Write the date or date range, who made the image, where the camera stood, which way it faced, and how you know. If the place is only approximate, say so and give a wide accuracy radius.</li>
                  <li><strong>Landmarks.</strong> Prefer a still that shows a lasting feature: a skyline, glacier snout, bridge, shoreline, or monument. Those frames georeference more reliably than close-ups of people.</li>
                  <li><strong>Rights.</strong> Contribute only works you own, family works you are authorized to share, or verified public-domain material. The Contribute form requires a license choice and a legal affirmation. New pins stay hidden until moderation.</li>
                </ol>
                <h2>Prepare with Grok Bot / AI</h2>
                <p className="help">Copy the vision-geolocation prompt into Grok Bot or any later vision model, attach your scans or transfers, and ask it to return a schema 1.0 GeoJSON plus stills package. Then use Contribute → Batch GeoJSON.</p>
                <pre className="prompt">{GROK_BOT_PROMPT}</pre>
                <div className="row">
                  <button className="primary" onClick={async () => { await navigator.clipboard.writeText(GROK_BOT_PROMPT); setCopied(true); }}>Copy Grok Bot Prompt</button>
                  <button onClick={async () => { await navigator.clipboard.writeText(JSON.stringify(IMPORT_SCHEMA, null, 2)); setCopied(true); }}>Copy import schema 1.0</button>
                </div>
                {copied && <p className="ok">Copied.</p>}
                <p className="help">Live schema: <a href="/api/schema">/api/schema</a></p>
                <pre className="prompt">{JSON.stringify(IMPORT_SCHEMA, null, 2)}</pre>
              </>
            )}

            {modal === "gis" && (
              <GisPanel
                copied={copiedGis}
                onCopied={setCopiedGis}
                visibleIds={visible.map((item) => item.id)}
                collections={[...new Set(items.map((item) => item.collection_name).filter((name): name is string => Boolean(name)))]}
                yearStart={filters.yearStart}
                yearEnd={filters.yearEnd}
              />
            )}

            {modal === "contributors" && (
              <>
                <h2>Contributors</h2>
                <p className="help">Approved public credits. Select a name to show only that contributor’s pins on the map.</p>
                <table>
                  <thead><tr><th>Contributor</th><th>Approved pins</th><th>Verified</th><th>Earliest year</th><th></th></tr></thead>
                  <tbody>
                    {contributors.map((row) => (
                      <tr key={row.contributor_name}>
                        <td>{row.contributor_name}{row.contributor_handle ? ` (${row.contributor_handle})` : ""}</td>
                        <td>{row.pin_count}</td>
                        <td>{row.verified_count}</td>
                        <td>{row.earliest_year}</td>
                        <td><button onClick={() => { setFilters((f) => ({ ...f, contributor: row.contributor_name })); setModal(null); }}>View pins</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {contributorMaps.length > 0 && (
                  <>
                    <h2>Saved maps</h2>
                    <ul className="mode-list">
                      {contributorMaps.map((row) => (
                        <li key={row.id}><a href={`/maps/${row.id}`}>{row.title}</a> · {row.contributor_name}</li>
                      ))}
                    </ul>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {savedOpen && (
        <div className="saved-panel">
          <button type="button" className="panel-collapse" onClick={() => setSavedOpen(false)}>Close</button>
          <h2>Saved</h2>
          <p className="help">
            {viewer.signedIn
              ? `Signed in${viewer.email ? ` as ${viewer.email}` : ""}${viewer.simulated ? " (local simulated viewer)" : ""}. Bookmarks persist with your account.`
              : "Signed out. Bookmarks stay in this browser until you sign in."}
          </p>
          <div className="row">
            <button type="button" className="primary" onClick={() => void saveCurrentView()}>Save map view</button>
          </div>
          <h2>Archive items</h2>
          <ul className="place-list">
            {savedItems.map((row) => (
              <li key={row.id}>
                <button type="button" className="ghost" onClick={() => { setSelectedId(row.item_id); setSavedOpen(false); }}>{row.label || row.item_id}</button>
              </li>
            ))}
          </ul>
          <h2>Map views</h2>
          <ul className="place-list">
            {savedViews.map((row) => (
              <li key={row.id}>
                <strong>{row.label || "Saved view"}</strong>
                <div className="row">
                  <button type="button" onClick={() => restoreView(row.view_json)}>Restore</button>
                  <button type="button" onClick={async () => { await navigator.clipboard.writeText(shareLinkFor(row.view_json)); setCopied(true); }}>Copy Share Link</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {linkedPlace && (
        <div className="saved-panel linked-place-card" style={{ top: savedOpen ? 560 : 196, left: filtersOpen && !filtersCollapsed && !phone ? 310 : 14 }}>
          <button type="button" className="panel-collapse" onClick={() => setLinkedPlace(null)}>Close</button>
          <h2>{linkedPlace.name}</h2>
          {linkedPlace.snippet && <p className="help">{linkedPlace.snippet}</p>}
          <ul className="place-list">
            {linkedStories.map((item) => (
              <li key={item.id}>
                <button type="button" className="ghost" onClick={() => {
                  if (isStoryMapItem(item)) window.location.href = `/stories/${encodeURIComponent(item.id)}`;
                  else { setSelectedId(item.id); setLinkedPlace(null); }
                }}>{item.title}</button>
                {isStoryMapItem(item) && <a className="story-read" href={`/stories/${encodeURIComponent(item.id)}`}>{storyReadLabel(item)}</a>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {(guideMode === "gis" || guideMode === "all") && <button
        type="button"
        className={`measure-toggle ${measureOn ? "active" : ""}`}
        onClick={() => { setMeasureOn((value) => !value); setSelectedId(null); }}
      >
        Measure
      </button>}

      {measureOn && (() => {
        const total = pathLengthMeters(measurePoints, measureMode === "area");
        const segment = lastSegment(measurePoints);
        const totalText = formatDistance(total);
        const segmentText = segment ? formatDistance(segment.meters) : null;
        const area = measureMode === "area" ? formatArea(polygonAreaM2(measurePoints)) : null;
        return (
          <div className="measure-panel">
            <div className="measure-modes">
              <button type="button" className={measureMode === "distance" ? "active" : ""} onClick={() => setMeasureMode("distance")}>Distance</button>
              <button type="button" className={measureMode === "area" ? "active" : ""} onClick={() => setMeasureMode("area")}>Area</button>
            </div>
            <p className="help">
              {measureMode === "distance"
                ? "Click the map to add points along a path."
                : "Click at least 3 points to close a polygon."}
            </p>
            {measureMode === "distance" ? (
              <>
                <p><strong>{measurePoints.length < 2 ? "Add points" : totalText.imperial}</strong></p>
                {measurePoints.length >= 2 && <p className="help">{totalText.metric}</p>}
                {segment && segmentText && (
                  <p className="help">
                    Last segment {segmentText.imperial} · {segmentText.metric} · bearing {formatBearing(segment.bearing)}
                  </p>
                )}
              </>
            ) : (
              <>
                <p><strong>{measurePoints.length < 3 ? "Add 3 or more points" : area?.acres}</strong></p>
                {area && measurePoints.length >= 3 && (
                  <>
                    <p className="help">{area.imperial}</p>
                    <p className="help">{area.metric}</p>
                    <p className="help">Perimeter {totalText.imperial} · {totalText.metric}</p>
                  </>
                )}
              </>
            )}
            <div className="measure-actions">
              <button type="button" onClick={() => setMeasurePoints((points) => points.slice(0, -1))} disabled={measurePoints.length === 0}>Undo last point</button>
              <button type="button" onClick={() => setMeasurePoints([])}>Clear</button>
              <button type="button" className="primary" onClick={() => { setMeasureOn(false); setMeasurePoints([]); }}>Exit Measure</button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

function GisPanel({ copied, onCopied, visibleIds, collections, yearStart, yearEnd }: { copied: string; onCopied: (value: string) => void; visibleIds: string[]; collections: string[]; yearStart: number; yearEnd: number }) {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const viewQuery = `ids=${encodeURIComponent(visibleIds.join(","))}&yearStart=${yearStart}&yearEnd=${yearEnd}`;
  const geojson = `${origin}/api/items.geojson`;
  const kml = `${origin}/api/items.kml`;
  const csv = `${origin}/api/items.csv`;
  const gpx = `${origin}/api/items.gpx`;
  const snippets = {
    "QGIS": `Layer → Add Layer → Add Vector Layer → Source type: Protocol: HTTP(S) → Protocol: HTTP(S) → URI: ${geojson}\nOr download GeoJSON / CSV from the buttons above and open the file in QGIS.`,
    "ArcGIS Pro / ArcGIS Online": `ArcGIS Pro: Map → Add Data → Data From Path → ${geojson}\nAlso: Add Data → GeoJSON, or add the CSV and set latitude / longitude fields.\nArcGIS Online Map Viewer and 3D Scene Viewer: Add → Add layer from URL → GeoJSON ${geojson} or CSV ${csv}.`,
    "Google Earth Pro / Web": `Open ${kml} in Google Earth Pro or Google Earth Web. Each pin has a TimeStamp year, so the built-in historical time slider works. The balloon shows a thumbnail and source link.`,
    "Python / GDAL / PostGIS / R": `import geopandas as gpd\ngdf = gpd.read_file("${geojson}")\nprint(gdf[["title", "capture_year", "category", "latitude", "longitude"]].head())\n\nogr2ogr -f GPKG earth-archive.gpkg "${geojson}"\nogr2ogr -f PostgreSQL PG:"dbname=gis" "${geojson}" -nln earth_archive\n\nlibrary(sf)\npins <- st_read("${geojson}")`,
  };
  async function copy(key: string, text: string) {
    await navigator.clipboard.writeText(text);
    onCopied(key);
  }
  return (
    <>
      <h2>Use in GIS</h2>
      <p className="help">Approved pins only. These live endpoints stay free and need no API key.</p>
      <div className="row">
        <a className="primary" href="/api/items.geojson?download=1">Download GeoJSON</a>
        <a className="ghost" href="/api/items.kml?download=1">Download KML</a>
        <a className="ghost" href="/api/items.csv?download=1">Download CSV</a>
        <a className="ghost" href="/api/items.gpx?download=1">Download GPX</a>
      </div>
      <p className="help">Current filtered view</p>
      <div className="row">
        <a className="primary" href={`/api/items.geojson?download=1&${viewQuery}`}>View GeoJSON</a>
        <a className="ghost" href={`/api/items.kml?download=1&${viewQuery}`}>View KML</a>
        <a className="ghost" href={`/api/items.gpx?download=1&${viewQuery}`}>View GPX</a>
        <a className="ghost" href={`/api/items.csv?download=1&${viewQuery}`}>View CSV</a>
      </div>
      <label>Saved collection
        <select defaultValue="" onChange={(event) => {
          const collection = event.target.value;
          if (!collection) return;
          window.location.href = `/api/items.geojson?download=1&collection=${encodeURIComponent(collection)}`;
        }}>
          <option value="">Export a collection as GeoJSON</option>
          {collections.map((name) => <option key={name} value={name}>{name}</option>)}
        </select>
      </label>
      <p className="help">Live URLs: <a href={geojson}>{geojson}</a> · <a href={kml}>{kml}</a> · <a href={csv}>{csv}</a> · <a href={gpx}>{gpx}</a></p>
      {Object.entries(snippets).map(([key, text]) => (
        <div key={key} className="field">
          <label>{key}</label>
          <pre className="prompt">{text}</pre>
          <button onClick={() => copy(key, text)}>{copied === key ? "Copied" : "Copy instructions"}</button>
        </div>
      ))}
    </>
  );
}

function LegalFields({
  form,
  setForm,
}: {
  form: typeof emptyContribute;
  setForm: (value: typeof emptyContribute) => void;
}) {
  return (
    <>
      <div className="field">
        <label>License</label>
        <select value={form.license} onChange={(e) => setForm({ ...form, license: e.target.value as License })}>
          {Object.entries(LICENSE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>
      <label className="help">
        <input type="checkbox" checked={form.attested} onChange={(e) => setForm({ ...form, attested: e.target.checked })} />{" "}
        I affirm that I hold the rights to share this work, or that the work is verified public domain, and that the metadata I entered is true to the best of my knowledge.
      </label>
    </>
  );
}

function NlcdControls({
  enabled,
  year,
  opacity,
  compare,
  yearLeft,
  yearRight,
  swipeOn,
  abSide,
  onEnabled,
  onYear,
  onOpacity,
  onCompare,
  onYearLeft,
  onYearRight,
  onSwipeOn,
  onFlip,
}: {
  enabled: boolean;
  year: number;
  opacity: number;
  compare: boolean;
  yearLeft: number;
  yearRight: number;
  swipeOn: boolean;
  abSide: "left" | "right";
  onEnabled: (value: boolean) => void;
  onYear: (value: number) => void;
  onOpacity: (value: number) => void;
  onCompare: (value: boolean) => void;
  onYearLeft: (value: number) => void;
  onYearRight: (value: number) => void;
  onSwipeOn: (value: boolean) => void;
  onFlip: () => void;
}) {
  const shownYear = abSide === "left" ? yearLeft : yearRight;
  return (
    <div className="nlcd-inline">
      <label className="nlcd-toggle">
        <input type="checkbox" checked={enabled} onChange={(event) => onEnabled(event.target.checked)} />
        Annual NLCD Land Cover (30 m CONUS)
      </label>
      {enabled && (
        <label className="nlcd-toggle">
          <input type="checkbox" checked={compare} onChange={(event) => onCompare(event.target.checked)} />
          Compare Years
        </label>
      )}
      {enabled && compare ? (
        <>
          <div className="nlcd-years">
            <label>
              Left
              <select value={yearLeft} onChange={(event) => onYearLeft(Number(event.target.value))}>
                {NLCD_YEARS.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </label>
            <label>
              Right
              <select value={yearRight} onChange={(event) => onYearRight(Number(event.target.value))}>
                {NLCD_YEARS.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="nlcd-compare-actions">
            <button type="button" className={swipeOn ? "active" : ""} onClick={() => onSwipeOn(true)}>Swipe</button>
            <button type="button" className={!swipeOn ? "active" : ""} onClick={onFlip}>
              A/B toggle{swipeOn ? "" : ` · ${shownYear}`}
            </button>
          </div>
        </>
      ) : (
        <label>
          Year
          <select value={year} onChange={(event) => onYear(Number(event.target.value))}>
            {NLCD_YEARS.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </label>
      )}
      <label>
        Opacity {Math.round(opacity * 100)}%
        <input
          type="range"
          min={0.15}
          max={0.9}
          step={0.05}
          value={opacity}
          onChange={(event) => onOpacity(Number(event.target.value))}
        />
      </label>
    </div>
  );
}

function pinInBounds(item: MediaItem, bounds: MapBounds) {
  if (item.lat === null || item.lon === null) return false;
  if (item.lat < bounds.south || item.lat > bounds.north) return false;
  if (bounds.west <= bounds.east) return item.lon >= bounds.west && item.lon <= bounds.east;
  return item.lon >= bounds.west || item.lon <= bounds.east;
}

function sourceEnabled(item: MediaItem, sources: string[]) {
  return (sources.includes("substack") && isSubstackStory(item)) || (sources.includes("articles") && isArticleStory(item)) || (sources.includes("books") && isBookItem(item));
}

function storyInBounds(item: MediaItem, bounds: MapBounds) {
  return item.related_places.some((place) => pinInBounds({ ...item, lat: place.lat, lon: place.lng }, bounds));
}

function countInView(items: MediaItem[], match: (item: MediaItem) => boolean) {
  return items.reduce((total, item) => total + (match(item) ? 1 : 0), 0);
}

function pillClass(selected: boolean, count: number) {
  const tone = count <= 0 ? "pill-red" : count <= 2 ? "pill-yellow" : "pill-green";
  return `chip ${tone} ${selected ? "on" : ""}`;
}

function ArchiveVideo({
  item,
  onProgress,
}: {
  item: MediaItem;
  onProgress: (progress: number | null) => void;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    let frame = 0;
    const publish = () => {
      if (!video.duration || !Number.isFinite(video.duration) || video.duration <= 0) return;
      onProgressRef.current(Math.min(1, Math.max(0, video.currentTime / video.duration)));
    };
    const loop = () => {
      publish();
      if (!video.paused && !video.ended) frame = requestAnimationFrame(loop);
    };
    const onPlay = () => {
      cancelAnimationFrame(frame);
      loop();
    };
    const onStop = () => {
      cancelAnimationFrame(frame);
      publish();
    };
    video.addEventListener("play", onPlay);
    video.addEventListener("timeupdate", publish);
    video.addEventListener("seeked", publish);
    video.addEventListener("pause", onStop);
    video.addEventListener("ended", onStop);
    return () => {
      cancelAnimationFrame(frame);
      video.pause();
      video.removeEventListener("play", onPlay);
      video.removeEventListener("timeupdate", publish);
      video.removeEventListener("seeked", publish);
      video.removeEventListener("pause", onStop);
      video.removeEventListener("ended", onStop);
      onProgressRef.current(null);
    };
  }, [item.id, item.video_url]);

  return (
    <video
      ref={ref}
      controls
      playsInline
      poster={item.image_url ?? undefined}
      src={item.video_url ?? undefined}
    />
  );
}
