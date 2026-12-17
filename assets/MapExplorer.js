// Map, boundary layers, population, search and mobile navigation

import { __toESM } from "./rolldown-runtime.js";
import {
  AnimatePresence,
  ArrowDown,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Close,
  Content,
  GraduationCap,
  House,
  Landmark,
  Layers,
  List,
  LoaderCircle,
  MapPin,
  Menu,
  Overlay,
  Palette,
  Portal,
  Root,
  School,
  Search,
  Title,
  Users,
  Vote,
  X,
  motion,
  require_jsx_runtime,
  require_react,
  require_react_dom,
  useLocation,
  useNavigate,
  useReducedMotion,
} from "./libraries.js";
import {
  MapContainer,
  Marker,
  Polygon,
  Popup,
  TileLayer,
  Tooltip,
  require_leaflet_src,
  useMap,
  useMapEvents,
} from "./map-libraries.js";
import { cn } from "./index.js";

// ── boundaryMeta ──
// src/components/map/data/boundaryMeta.js

function boundaryDate(data) {
  return data
    ? new Date(data.pulledAt).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
        day: "numeric",
      })
    : "…";
}

// ── ExplorerLogo ──
// src/components/map/ExplorerLogo.jsx

var import_react = __toESM(require_react(), 1);
var import_react_dom = __toESM(require_react_dom(), 1);
var import_jsx_runtime = require_jsx_runtime();
function ExplorerLogo() {
  return (0, import_jsx_runtime.jsxs)("svg", {
    width: "44",
    height: "44",
    viewBox: "0 0 100 100",
    "aria-hidden": "true",
    className: "shrink-0",
    children: [
      (0, import_jsx_runtime.jsx)("path", {
        fill: "#0cb4a5",
        d: "M40 44 37 18 7 19 10 39 13 44 12 53 9 53 10 81H93L86 75V51H62V43Z",
      }),
      (0, import_jsx_runtime.jsx)("path", {
        fill: "#0783ca",
        d: "M10 81 9 62 Q18 56 28 64 T45 66 Q58 60 66 67 T86 66V75L93 81Z",
      }),
      (0, import_jsx_runtime.jsx)("path", {
        fill: "none",
        stroke: "#acf8ff",
        strokeWidth: "3.5",
        d: "M9 62 Q18 56 28 64 T45 66 Q58 60 66 67 T86 66 M45 66 Q34 62 31 52 T19 40",
      }),
      (0, import_jsx_runtime.jsx)("path", {
        fill: "#ffbf22",
        stroke: "#092344",
        strokeWidth: "3",
        strokeLinejoin: "round",
        d: "M45 66C40 58 28 45 28 34a17 17 0 0 1 34 0C62 45 50 58 45 66Z",
      }),
      (0, import_jsx_runtime.jsx)("circle", {
        cx: "45",
        cy: "34",
        r: "7",
        fill: "#092344",
      }),
    ],
  });
}

// ── useAddressSearch ──
// src/components/map/useAddressSearch.jsx

function titleCase$1(name) {
  return String(name)
    .toLowerCase()
    .replace(/(^|[\s-])([a-z])/g, (_, gap, letter) => gap + letter.toUpperCase());
}
function inRing(ring, x, y) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[j],
      [c, d] = ring[i];
    if (b > y !== d > y && x < a + ((y - b) * (c - a)) / (d - b)) inside = !inside;
  }
  return inside;
}
function attributesAt(features, lng, lat) {
  return features.find(({ geometry: { type, coordinates } }) => {
    return (type === "MultiPolygon" ? coordinates : [coordinates]).some(
      ([outer, ...holes]) => inRing(outer, lng, lat) && !holes.some((r) => inRing(r, lng, lat)),
    );
  })?.properties;
}
async function searchAddress(address, data, failed) {
  if (!data)
    throw Error(
      failed
        ? "Map boundaries couldn't load. Refresh the page and try again."
        : "Map boundaries are loading. Try again in a moment.",
    );
  const params = new URLSearchParams({
    format: "json",
    limit: "1",
    q: address.trim(),
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1e4);
  let matches;
  try {
    const response = await fetch("https://nominatim.openstreetmap.org/search?" + params, {
      headers: { "Accept-Language": "en" },
      signal: controller.signal,
    });
    if (!response.ok) throw Error();
    matches = await response.json();
    if (!Array.isArray(matches)) throw Error();
  } catch {
    throw Error(
      "Couldn't reach the OpenStreetMap address service. Check your connection or try again later.",
    );
  } finally {
    clearTimeout(timer);
  }
  if (!matches.length) throw Error("Address not found. Try including the town and ZIP code.");
  const lat = Number(matches[0].lat),
    lng = Number(matches[0].lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng))
    throw Error("No valid location returned. Try a more specific address.");
  const at = (key) => attributesAt(data[key], lng, lat);
  const village = at("villages");
  const town = village
    ? data.towns.find((f) => Math.floor(f.properties.SWIS / 100) === Math.floor(village.SWIS / 100))
        ?.properties
    : at("towns");
  if (!town && !village)
    throw Error(
      "That address is outside of Broome County. Please search for an address within Broome County, NY.",
    );
  const school = at("schoolDistricts")?.NAME;
  const senate = at("senate")?.DISTRICT;
  const congress = at("congressional")?.DISTRICT;
  return {
    lat,
    lng,
    display: matches[0].display_name || address,
    boundaries: [
      {
        layer: "Municipality",
        value: town?.FULLNAME,
      },
      {
        layer: "Village",
        value: village?.FULLNAME,
      },
      {
        layer: "Election District",
        value: at("electionDistricts")?.FULLNAME,
      },
      {
        layer: "Binghamton City Council District",
        value: at("council")?.DISTRICT,
      },
      {
        layer: "County Legislature",
        value: at("legislative")?.DISTRICT,
      },
      {
        layer: "School District",
        value: school && titleCase$1(school),
      },
      {
        layer: "State Assembly",
        value: at("assembly")?.DISTRICT,
      },
      {
        layer: "State Senate",
        value: senate && String(Number(senate)),
      },
      {
        layer: "Congressional District",
        value: congress && "NY-" + Number(congress),
      },
    ].filter((b) => b.value),
  };
}

// ── AddressSearch ──
// src/components/map/AddressSearch.jsx

function AddressSearch({ boundaries, boundaryError, onResult, onClear, result, query, setQuery }) {
  const [loading, setLoading] = (0, import_react.useState)(false);
  const [error, setError] = (0, import_react.useState)(null);
  const request = import_react.useRef(0);
  import_react.useEffect(
    () => () => {
      request.current++;
    },
    [],
  );
  const handleSearch = async (e) => {
    e.preventDefault();
    if (loading || !query.trim()) return;
    setLoading(true);
    setError(null);
    const id = ++request.current;
    try {
      const res = await searchAddress(query, boundaries, boundaryError);
      if (id === request.current) onResult(res);
    } catch (err) {
      if (id === request.current) setError(err.message);
    } finally {
      if (id === request.current) setLoading(false);
    }
  };
  const handleClear = () => {
    setQuery("");
    request.current++;
    setLoading(false);
    setError(null);
    onClear();
  };
  return (0, import_jsx_runtime.jsxs)("div", {
    className: "mb-4",
    children: [
      (0, import_jsx_runtime.jsxs)("div", {
        className: "flex items-center gap-2 mb-2 px-1",
        children: [
          (0, import_jsx_runtime.jsx)(Search, { className: "w-3.5 h-3.5 text-muted-foreground" }),
          (0, import_jsx_runtime.jsx)("span", {
            className: "text-xs font-semibold text-muted-foreground uppercase tracking-wider",
            children: "Address Lookup",
          }),
        ],
      }),
      (0, import_jsx_runtime.jsxs)("form", {
        onSubmit: handleSearch,
        className: "relative",
        children: [
          (0, import_jsx_runtime.jsx)("input", {
            "aria-label": "Street address",
            enterKeyHint: "search",
            type: "text",
            value: query,
            onChange: (e) => setQuery(e.target.value),
            placeholder: "Enter an address…",
            className:
              "w-full text-sm bg-muted/60 border border-border rounded-lg pl-3 pr-12 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent",
          }),
          (query || result) &&
            (0, import_jsx_runtime.jsx)("button", {
              "aria-label": "Clear search",
              type: "button",
              onClick: handleClear,
              className:
                "absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground",
              children: (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" }),
            }),
        ],
      }),
      (0, import_jsx_runtime.jsxs)("button", {
        onClick: handleSearch,
        disabled: loading || !query.trim(),
        className:
          "mt-2 w-full flex items-center justify-center gap-2 text-xs font-medium bg-primary text-primary-foreground rounded-lg py-1.5 px-3 hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors",
        children: [
          loading
            ? (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin" })
            : (0, import_jsx_runtime.jsx)(Search, { className: "w-3.5 h-3.5" }),
          loading ? "Searching…" : "Search",
        ],
      }),
      (0, import_jsx_runtime.jsxs)(AnimatePresence, {
        children: [
          error &&
            (0, import_jsx_runtime.jsxs)(motion.div, {
              initial: {
                opacity: 0,
                y: -4,
              },
              animate: {
                opacity: 1,
                y: 0,
              },
              exit: { opacity: 0 },
              role: "alert",
              className:
                "mt-2 flex items-start gap-2 p-2.5 rounded-lg bg-destructive/10 border border-destructive/20",
              children: [
                (0, import_jsx_runtime.jsx)(CircleAlert, {
                  className: "w-3.5 h-3.5 text-destructive mt-0.5 flex-shrink-0",
                }),
                (0, import_jsx_runtime.jsx)("p", {
                  className: "text-xs text-destructive leading-snug",
                  children: error,
                }),
              ],
            }),
          result &&
            (0, import_jsx_runtime.jsxs)(motion.div, {
              initial: {
                opacity: 0,
                y: -4,
              },
              animate: {
                opacity: 1,
                y: 0,
              },
              exit: { opacity: 0 },
              className: "mt-3 space-y-1",
              children: [
                (0, import_jsx_runtime.jsxs)("div", {
                  className: "flex items-start gap-2 px-1 mb-2",
                  children: [
                    (0, import_jsx_runtime.jsx)(MapPin, {
                      className: "w-3.5 h-3.5 text-primary mt-0.5 flex-shrink-0",
                    }),
                    (0, import_jsx_runtime.jsx)("p", {
                      className: "text-xs text-foreground leading-snug line-clamp-2",
                      children: result.display,
                    }),
                  ],
                }),
                (0, import_jsx_runtime.jsx)("p", {
                  className:
                    "text-[11px] font-semibold text-muted-foreground uppercase tracking-wider px-1 mb-1",
                  children: "Boundaries",
                }),
                result.boundaries.map((b) =>
                  (0, import_jsx_runtime.jsxs)(
                    "div",
                    {
                      className:
                        "flex items-start justify-between gap-2 px-2 py-1.5 rounded-md bg-muted/50 border border-border/50",
                      children: [
                        (0, import_jsx_runtime.jsx)("span", {
                          className: "text-[11px] text-muted-foreground flex-shrink-0",
                          children: b.layer,
                        }),
                        (0, import_jsx_runtime.jsx)("span", {
                          className: "text-[11px] font-medium text-foreground text-right",
                          children: b.value,
                        }),
                      ],
                    },
                    b.layer,
                  ),
                ),
              ],
            }),
        ],
      }),
    ],
  });
}

// ── letterIcons ──
// src/components/map/letterIcons.jsx

var import_leaflet_src = __toESM(require_leaflet_src(), 1);
var base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};
function LetterS({ className }) {
  return (0, import_jsx_runtime.jsx)("svg", {
    ...base,
    className,
    "aria-hidden": "true",
    children: (0, import_jsx_runtime.jsx)("path", {
      d: "M16.5 7.2c-.9-1.4-2.5-2.2-4.3-2.2-2.4 0-4.2 1.3-4.2 3.2 0 2 1.8 2.7 4.2 3.2 2.4.5 4.3 1.2 4.3 3.2 0 1.9-1.9 3.2-4.3 3.2-1.9 0-3.6-.8-4.5-2.3",
    }),
  });
}
function LetterA({ className }) {
  return (0, import_jsx_runtime.jsxs)("svg", {
    ...base,
    className,
    "aria-hidden": "true",
    children: [
      (0, import_jsx_runtime.jsx)("path", { d: "M6 19.5 12 4.5l6 15" }),
      (0, import_jsx_runtime.jsx)("path", { d: "M8.6 14h6.8" }),
    ],
  });
}

// ── boundaryData ──
// src/components/map/boundaryData.jsx

var COUNTY_CENTER = [42.16, -75.82];
var LAYER_CONFIG = {
  electionDistricts: {
    label: "Election Districts",
    description: "Broome County election districts",
    icon: "Vote",
  },
  villages: {
    label: "Villages",
    description: "Incorporated village boundaries",
    icon: "Home",
  },
  municipalities: {
    label: "Towns & City",
    description: "Official municipal boundaries",
    icon: "Building2",
  },
  council: {
    label: "Binghamton City Council",
    description: "7 city council districts",
    icon: "Landmark",
  },
  legislative: {
    label: "County Legislature",
    description: "15 county legislative districts",
    icon: "School",
  },
  schoolDistricts: {
    label: "School Districts",
    description: "Public school district boundaries",
    icon: "GraduationCap",
  },
  assembly: {
    label: "State Assembly",
    description: "NY State Assembly districts",
    icon: "LetterA",
  },
  stateSenate: {
    label: "State Senate",
    description: "NY State Senate districts",
    icon: "LetterS",
  },
  congressional: {
    label: "Congressional",
    description: "US Congressional district",
    icon: "Landmark",
  },
};

// ── layerIcons ──
// src/components/map/layerIcons.jsx

var LAYER_ICONS = {
  Building2,
  Home: House,
  Landmark,
  Vote,
  School,
  GraduationCap,
  LetterA,
  LetterS,
};
function layerIconFor(layerKey) {
  const name = LAYER_CONFIG[layerKey]?.icon;
  return name ? LAYER_ICONS[name] : null;
}

// ── enrollment ──
// src/components/map/enrollment.js

var ENROLLMENT_NOTE = "2026";
var VILLAGE_ESTIMATE_NOTE = "2026 est.";
var ESTIMATED_VILLAGES = new Set([
  "Village of Deposit",
  "Village of Lisle",
  "Village of Whitney Point",
]);
var RAW = {
  electionDistricts: {
    "Barker 1": [158, 429, 15, 10, 36, 197, 845],
    "Barker 2": [168, 501, 20, 5, 47, 269, 1010],
    "Binghamton 1": [416, 528, 27, 8, 61, 293, 1333],
    "Binghamton 2": [376, 435, 20, 5, 53, 303, 1192],
    "Binghamton 3": [307, 567, 18, 5, 53, 272, 1222],
    "Chenango 1": [426, 564, 26, 4, 49, 385, 1454],
    "Chenango 2": [288, 514, 20, 8, 65, 287, 1182],
    "Chenango 3": [400, 510, 19, 5, 57, 359, 1350],
    "Chenango 4": [452, 521, 26, 3, 63, 313, 1378],
    "Chenango 5": [307, 402, 24, 9, 43, 241, 1026],
    "Chenango 6": [301, 446, 13, 3, 40, 275, 1078],
    "Chenango 7": [309, 463, 9, 1, 29, 238, 1049],
    "City 1": [255, 136, 2, 3, 16, 172, 584],
    "City 2": [467, 214, 9, 13, 31, 333, 1067],
    "City 3": [519, 227, 8, 18, 41, 406, 1219],
    "City 4": [562, 218, 13, 13, 23, 294, 1123],
    "City 5": [405, 185, 16, 13, 37, 223, 879],
    "City 6": [428, 127, 17, 12, 29, 263, 876],
    "City 7": [501, 154, 8, 9, 44, 200, 916],
    "City 8": [561, 141, 7, 13, 28, 306, 1056],
    "City 9": [376, 139, 8, 16, 25, 254, 818],
    "City 10": [624, 267, 15, 45, 60, 537, 1548],
    "City 11": [610, 285, 12, 38, 65, 466, 1476],
    "City 12": [217, 84, 3, 8, 16, 144, 472],
    "City 13": [717, 263, 21, 26, 38, 502, 1567],
    "City 14": [250, 111, 9, 14, 19, 239, 642],
    "City 15": [540, 312, 18, 13, 60, 336, 1279],
    "City 16": [592, 351, 18, 13, 85, 380, 1439],
    "City 17": [457, 244, 7, 13, 43, 211, 975],
    "City 18": [414, 305, 15, 7, 32, 217, 990],
    "City 19": [87, 31, 1, 1, 2, 64, 186],
    "City 20": [493, 190, 4, 10, 38, 215, 950],
    "City 21": [54, 21, 1, 2, 4, 28, 110],
    "City 22": [622, 414, 10, 11, 50, 294, 1401],
    "City 23": [511, 240, 15, 22, 41, 371, 1200],
    "City 24": [430, 216, 12, 12, 37, 295, 1002],
    "City 25": [509, 280, 11, 15, 35, 294, 1144],
    "City 26": [541, 294, 12, 16, 40, 313, 1216],
    "City 27": [476, 309, 30, 11, 44, 338, 1208],
    "City 28": [240, 93, 2, 17, 20, 201, 573],
    "City 29": [15, 11, 0, 0, 3, 7, 36],
    "City 30": [0, 0, 0, 0, 0, 0, 0],
    "Colesville 1": [342, 849, 42, 10, 71, 444, 1758],
    "Colesville 2": [278, 813, 28, 7, 62, 413, 1601],
    "Conklin 1": [215, 369, 15, 5, 55, 233, 892],
    "Conklin 2": [254, 426, 21, 4, 39, 232, 976],
    "Conklin 3": [258, 422, 13, 3, 47, 232, 975],
    "Conklin 4": [177, 353, 14, 9, 38, 230, 821],
    "Dickinson 1": [278, 275, 16, 7, 52, 235, 863],
    "Dickinson 2": [379, 335, 28, 2, 33, 266, 1043],
    "Dickinson 3": [403, 352, 24, 3, 41, 284, 1107],
    "Dickinson 4": [105, 127, 3, 1, 20, 79, 335],
    "Fenton 1": [484, 535, 15, 5, 56, 344, 1439],
    "Fenton 2": [147, 241, 18, 2, 17, 107, 532],
    "Fenton 3": [272, 579, 17, 15, 55, 337, 1275],
    "Fenton 4": [343, 645, 25, 4, 57, 349, 1423],
    "Kirkwood 1": [238, 347, 10, 4, 31, 161, 791],
    "Kirkwood 2": [151, 266, 15, 1, 17, 152, 602],
    "Kirkwood 3": [427, 669, 34, 6, 60, 431, 1627],
    "Kirkwood 4": [193, 438, 8, 5, 28, 187, 859],
    "Lisle 1": [323, 959, 25, 10, 82, 415, 1814],
    "Maine 1": [291, 493, 20, 8, 53, 331, 1196],
    "Maine 2": [281, 538, 29, 10, 49, 309, 1216],
    "Maine 3": [389, 598, 34, 7, 70, 360, 1458],
    "Nanticoke 1": [187, 526, 38, 4, 40, 238, 1033],
    "Sanford 1": [339, 903, 17, 4, 85, 348, 1696],
    "Triangle 1": [194, 357, 18, 5, 38, 221, 833],
    "Triangle 2": [224, 504, 10, 6, 49, 248, 1041],
    "Union 1": [476, 344, 15, 11, 40, 354, 1240],
    "Union 2": [469, 323, 22, 11, 37, 380, 1242],
    "Union 3": [415, 292, 17, 12, 45, 381, 1162],
    "Union 4": [460, 280, 18, 18, 51, 440, 1267],
    "Union 5": [377, 315, 23, 4, 33, 276, 1028],
    "Union 6": [358, 268, 16, 7, 30, 286, 965],
    "Union 7": [421, 257, 11, 12, 39, 316, 1056],
    "Union 8": [427, 342, 21, 4, 40, 339, 1173],
    "Union 9": [348, 371, 14, 0, 34, 278, 1045],
    "Union 10": [452, 366, 22, 10, 57, 342, 1249],
    "Union 11": [402, 329, 29, 13, 40, 343, 1156],
    "Union 12": [497, 301, 7, 14, 42, 412, 1273],
    "Union 13": [581, 202, 19, 22, 41, 480, 1345],
    "Union 14": [378, 321, 8, 14, 53, 322, 1096],
    "Union 15": [431, 320, 11, 7, 32, 268, 1069],
    "Union 16": [469, 343, 19, 9, 46, 343, 1229],
    "Union 17": [340, 340, 15, 8, 54, 301, 1058],
    "Union 18": [433, 428, 17, 1, 50, 343, 1272],
    "Union 19": [231, 195, 4, 5, 32, 168, 635],
    "Union 20": [502, 562, 27, 8, 46, 380, 1525],
    "Union 21": [147, 220, 11, 3, 16, 132, 529],
    "Union 22": [360, 408, 20, 2, 39, 269, 1098],
    "Union 23": [432, 367, 15, 4, 35, 289, 1142],
    "Union 24": [479, 439, 18, 3, 56, 285, 1280],
    "Union 25": [362, 340, 10, 4, 40, 235, 991],
    "Union 26": [350, 362, 15, 3, 34, 228, 992],
    "Union 27": [420, 358, 14, 9, 36, 249, 1086],
    "Union 28": [268, 210, 14, 10, 39, 239, 780],
    "Union 29": [369, 406, 13, 1, 39, 281, 1109],
    "Union 30": [345, 329, 20, 5, 39, 240, 978],
    "Union 31": [381, 355, 19, 6, 54, 295, 1110],
    "Union 32": [351, 274, 12, 6, 40, 303, 986],
    "Union 33": [191, 139, 7, 4, 15, 167, 523],
    "Union 34": [376, 381, 9, 4, 35, 227, 1032],
    "Union 35": [322, 404, 9, 0, 33, 232, 1e3],
    "Union 36": [227, 301, 9, 2, 35, 160, 734],
    "Vestal 1": [265, 407, 14, 1, 38, 234, 959],
    "Vestal 2": [352, 373, 17, 4, 40, 319, 1105],
    "Vestal 3": [224, 260, 18, 2, 26, 239, 769],
    "Vestal 4": [386, 333, 15, 7, 39, 332, 1112],
    "Vestal 5": [311, 191, 10, 4, 20, 210, 746],
    "Vestal 6": [419, 372, 12, 2, 44, 241, 1090],
    "Vestal 7": [377, 351, 19, 2, 47, 299, 1095],
    "Vestal 8": [367, 318, 17, 2, 47, 295, 1046],
    "Vestal 9": [432, 256, 8, 3, 47, 301, 1047],
    "Vestal 10": [325, 204, 4, 4, 25, 256, 818],
    "Vestal 11": [1249, 247, 10, 10, 20, 841, 2377],
    "Vestal 12": [1016, 293, 8, 2, 10, 836, 2165],
    "Vestal 13": [351, 540, 23, 5, 45, 320, 1284],
    "Vestal 14": [312, 424, 18, 4, 45, 285, 1088],
    "Vestal 15": [318, 306, 5, 2, 24, 260, 915],
    "Vestal 16": [318, 360, 12, 0, 42, 237, 969],
    "Vestal 17": [103, 165, 3, 1, 27, 101, 400],
    "Vestal 18": [650, 344, 12, 3, 37, 402, 1448],
    "Windsor 1": [255, 578, 32, 3, 33, 272, 1173],
    "Windsor 2": [235, 510, 27, 2, 53, 306, 1133],
    "Windsor 3": [262, 609, 26, 5, 53, 277, 1232],
    "Windsor 4": [153, 263, 9, 4, 28, 151, 608],
  },
  villages: {
    "Village of Endicott": [2976, 2079, 122, 75, 275, 2433, 7960],
    "Village of Johnson City": [3516, 2552, 131, 84, 339, 2784, 9406],
    "Village of Port Dickinson": [403, 352, 24, 3, 41, 284, 1107],
    "Village of Windsor": [153, 263, 9, 4, 28, 151, 608],
    "Village of Deposit": [110, 294, 6, 1, 28, 113, 552],
    "Village of Lisle": [42, 124, 3, 1, 11, 54, 235],
    "Village of Whitney Point": [143, 294, 10, 4, 30, 160, 641],
  },
  legislative: {
    1: [2303, 4463, 173, 50, 374, 2449, 9812],
    2: [2119, 4074, 155, 46, 363, 2180, 8937],
    3: [2106, 3265, 131, 40, 373, 1896, 7811],
    4: [4560, 2007, 74, 37, 213, 3345, 10236],
    5: [3303, 3711, 155, 24, 398, 2729, 10320],
    6: [3062, 2350, 123, 70, 323, 2542, 8470],
    7: [2997, 3446, 175, 64, 368, 2558, 9608],
    8: [3766, 3574, 158, 47, 411, 2610, 10566],
    9: [1968, 4354, 172, 52, 406, 2260, 9212],
    10: [3402, 3522, 142, 47, 437, 2392, 9942],
    11: [3109, 1967, 79, 83, 283, 2213, 7734],
    12: [3170, 2878, 166, 44, 352, 2393, 9003],
    13: [3698, 1402, 80, 94, 249, 2197, 7720],
    14: [2794, 1149, 68, 147, 223, 2142, 6523],
    15: [3723, 1995, 96, 100, 291, 2212, 8417],
  },
  assembly: {
    121: [22938, 39256, 1691, 452, 3902, 23963, 92202],
    123: [34095, 23398, 1079, 718, 3056, 24494, 86840],
    124: [24302, 38859, 1619, 454, 3794, 24072, 93100],
    131: [26853, 37260, 2193, 507, 3532, 27496, 97841],
  },
  senate: {
    51: [68758, 85081, 4756, 1310, 8336, 62159, 230400],
    52: [86650, 55911, 2552, 1545, 7104, 57001, 210763],
  },
  congressional: { 19: [193141, 172075, 10684, 4041, 20282, 153127, 553350] },
};
function toEnrollment(row) {
  if (!row) return null;
  const [dem, rep, con, wor, oth, blank, total] = row;
  return {
    dem,
    rep,
    con,
    wor,
    oth,
    blank,
    total,
  };
}
function getEnrollment(kind, key) {
  const table = RAW[kind];
  return toEnrollment(table?.[key] ?? table?.[Number(key)]);
}
function getMunicipalityEnrollment(municipality) {
  const prefix = `${municipality} `;
  const rows = Object.entries(RAW.electionDistricts)
    .filter(([name]) => name.startsWith(prefix))
    .map(([, row]) => row);
  if (!rows.length) return null;
  return toEnrollment(
    rows.reduce((sum, row) => sum.map((count, i) => count + row[i]), [0, 0, 0, 0, 0, 0, 0]),
  );
}

// ── boundarySources ──
// src/components/map/boundarySources.js

var county = "https://gis.broomecountyny.gov/arcgis/rest/services/elections/";
function populationSource(feature) {
  const { layerKey, name, profileUrl } = feature;
  if (profileUrl)
    return {
      url: profileUrl,
      note: "Full school district",
    };
  const number = name.match(/\d+/)?.[0];
  switch (layerKey) {
    case "municipalities":
    case "villages":
      return {
        url: county + "Redistricting_2020_basemap/MapServer/3",
        note:
          "Broome County GIS · POP2020" +
          (name === "Village of Deposit"
            ? " · Broome portion only"
            : feature.type === "town"
              ? " · Includes village residents"
              : ""),
      };
    case "legislative":
      return {
        url: county + "Redistricting_2020_EDs_basemap/MapServer",
        note: "Broome County GIS · Sum of 2020 election district populations",
      };
    case "assembly":
      return {
        url: `https://censusreporter.org/profiles/62000US36${number}-assembly-district-${number}-ny/`,
        note: "Census Reporter · ACS 2020–24",
      };
    case "stateSenate":
      return {
        url: `https://censusreporter.org/profiles/61000US36${number.padStart(3, "0")}-state-senate-district-${number}-ny/`,
        note: "Census Reporter · ACS 2020–24",
      };
    case "congressional":
      return {
        url: `https://datausa.io/profile/geo/congressional-district-${number}-ny`,
        note: "Data USA · ACS 2020–24",
      };
    default:
      return null;
  }
}
function registrationSource({ layerKey, name }) {
  const district = {
    assembly: "assembly",
    stateSenate: "senate",
    congressional: "congressional",
  }[layerKey];
  const notes = {
    electionDistricts: "Broome County report",
    council: "Binghamton · Sum of city election districts",
    legislative: "Broome County · Sum of election districts",
    municipalities: "Broome County · Sum of election districts",
    villages: ESTIMATED_VILLAGES.has(name)
      ? "Broome County · Estimated from the town total using the village’s share of the 2020 population."
      : "Broome County · Village election districts",
  };
  if (!district && !notes[layerKey]) return null;
  return {
    url: `https://elections.ny.gov/enrollment-${district || "election"}-district`,
    note: "NYS Board of Elections · Nov 1, 2026" + (district ? "" : " · " + notes[layerKey]),
  };
}

// ── FeaturePopup ──
// src/components/map/FeaturePopup.jsx

function SourceLink({ source, children }) {
  if (!source) return null;
  return (0, import_jsx_runtime.jsxs)("div", {
    className: "text-sm leading-snug",
    children: [
      (0, import_jsx_runtime.jsxs)("a", {
        href: source.url,
        target: "_blank",
        rel: "noopener noreferrer",
        className: "gap-1.5 underline underline-offset-4 font-medium text-foreground",
        children: [
          children,
          (0, import_jsx_runtime.jsx)("span", {
            "aria-hidden": "true",
            children: "↗",
          }),
          (0, import_jsx_runtime.jsx)("span", {
            className: "sr-only",
            children: " (opens in a new tab)",
          }),
        ],
      }),
      (0, import_jsx_runtime.jsx)("div", {
        className: "text-muted-foreground",
        children: source.note,
      }),
    ],
  });
}
var LAYER_LABELS = {
  municipalities: (f) => f.type,
  villages: () => "village",
  electionDistricts: () => "election district",
  council: () => "Binghamton City Council",
  legislative: () => "legislative district",
  schoolDistricts: () => "school district",
  assembly: () => "assembly district",
  stateSenate: () => "senate district",
  congressional: () => "congressional district",
};
var PARTY_ROWS = [
  {
    key: "dem",
    label: "Democratic",
  },
  {
    key: "rep",
    label: "Republican",
  },
  {
    key: "con",
    label: "Conservative",
  },
  {
    key: "wor",
    label: "Working Families",
  },
  {
    key: "oth",
    label: "Other",
  },
  {
    key: "blank",
    label: "No party",
  },
];
function FeaturePopup({ feature, onClose }) {
  if (!feature) return null;
  const voterSource = registrationSource(feature);
  const registeredVoters = feature.registeredVoters ?? feature.partyBreakdown?.total ?? null;
  const LayerIcon = feature.layerKey ? layerIconFor(feature.layerKey) : null;
  const label = feature.layerKey ? LAYER_LABELS[feature.layerKey]?.(feature) : feature.type;
  return (0, import_jsx_runtime.jsxs)(motion.div, {
    initial: {
      opacity: 0,
      y: 10,
      scale: 0.95,
      x: "-50%",
    },
    animate: {
      opacity: 1,
      y: 0,
      scale: 1,
      x: "-50%",
    },
    exit: {
      opacity: 0,
      y: 10,
      scale: 0.95,
      x: "-50%",
    },
    style: { transformOrigin: "bottom center" },
    role: "region",
    "aria-label": "Boundary details",
    className:
      "feature-popup absolute bottom-6 left-1/2 z-[1000] bg-card border border-border rounded-xl shadow-2xl p-4 min-w-[260px] max-w-[320px]",
    children: [
      (0, import_jsx_runtime.jsx)("button", {
        "aria-label": "Close boundary details",
        onClick: onClose,
        className: "absolute top-2 right-2 p-1 rounded-md hover:bg-muted transition-colors",
        children: (0, import_jsx_runtime.jsx)(X, {
          className: "w-3.5 h-3.5 text-muted-foreground",
        }),
      }),
      (0, import_jsx_runtime.jsxs)("div", {
        className: "flex items-start gap-3 pr-10",
        children: [
          (0, import_jsx_runtime.jsx)("div", {
            className: "w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0",
            style: {
              backgroundColor: feature.color + "22",
              color: feature.color,
            },
            children: LayerIcon
              ? (0, import_jsx_runtime.jsx)(LayerIcon, { className: "w-5 h-5" })
              : (0, import_jsx_runtime.jsx)("div", {
                  className: "w-4 h-4 rounded-sm",
                  style: { backgroundColor: feature.color },
                }),
          }),
          (0, import_jsx_runtime.jsxs)("div", {
            className: "flex-1 min-w-0",
            children: [
              (0, import_jsx_runtime.jsx)("h3", {
                className: "font-semibold text-sm text-foreground leading-tight",
                children: feature.name,
              }),
              label &&
                (0, import_jsx_runtime.jsx)("span", {
                  className: "inline-block mt-1 text-[11px] text-muted-foreground capitalize",
                  children: label,
                }),
            ],
          }),
        ],
      }),
      feature.elections &&
        (0, import_jsx_runtime.jsxs)("a", {
          className: "block mt-2 text-sm underline",
          target: "_blank",
          rel: "noopener noreferrer",
          href: "https://www.broomevotes.com/_files/ugd/be9a23_500724f0744f416f8815e3779f655b29.pdf",
          children: ["City election districts ", feature.elections.join(", ")],
        }),
      (voterSource || feature.population || feature.parent) &&
        (0, import_jsx_runtime.jsxs)("div", {
          className: "mt-3 pt-3 border-t border-border space-y-2",
          children: [
            feature.population &&
              (0, import_jsx_runtime.jsxs)("div", {
                className: "flex items-center gap-2 text-xs",
                children: [
                  (0, import_jsx_runtime.jsx)(Users, {
                    className: "w-3.5 h-3.5 text-muted-foreground",
                  }),
                  (0, import_jsx_runtime.jsx)("span", {
                    className: "text-muted-foreground",
                    children: "Population:",
                  }),
                  (0, import_jsx_runtime.jsx)("span", {
                    className: "font-medium text-foreground",
                    children: feature.population.toLocaleString(),
                  }),
                  feature.populationNote &&
                    (0, import_jsx_runtime.jsxs)("span", {
                      className: "text-[10px] text-muted-foreground",
                      children: ["(", feature.populationNote, ")"],
                    }),
                ],
              }),
            feature.densityLabel &&
              (0, import_jsx_runtime.jsxs)("div", {
                className: "text-xs",
                children: [
                  "Population density: ",
                  feature.densityLabel,
                  feature.densityNote &&
                    (0, import_jsx_runtime.jsx)("div", { children: feature.densityNote }),
                ],
              }),
            registeredVoters != null &&
              (0, import_jsx_runtime.jsxs)("div", {
                className: "space-y-1.5",
                children: [
                  (0, import_jsx_runtime.jsxs)("div", {
                    className: "flex items-center gap-2 text-xs",
                    children: [
                      (0, import_jsx_runtime.jsx)(Users, {
                        className: "w-3.5 h-3.5 text-muted-foreground",
                      }),
                      (0, import_jsx_runtime.jsx)("span", {
                        className: "text-muted-foreground",
                        children: "Registered voters:",
                      }),
                      (0, import_jsx_runtime.jsx)("span", {
                        className: "font-medium text-foreground",
                        children: registeredVoters.toLocaleString(),
                      }),
                      feature.enrollmentNote &&
                        (0, import_jsx_runtime.jsxs)("span", {
                          className: "text-[10px] text-muted-foreground",
                          children: ["(", feature.enrollmentNote, ")"],
                        }),
                    ],
                  }),
                  ((feature.layerKey === "electionDistricts" && feature.name === "City 30") ||
                    (feature.layerKey === "council" && feature.elections?.includes(30))) &&
                    (0, import_jsx_runtime.jsx)("p", {
                      className: "text-xs text-muted-foreground",
                      children:
                        "The November 2026 state report omits City 30. This map counts it as zero registered voters.",
                    }),
                  feature.partyBreakdown &&
                    (0, import_jsx_runtime.jsx)("div", {
                      className: "pl-5 space-y-0.5",
                      children: PARTY_ROWS.map(({ key, label }) =>
                        (0, import_jsx_runtime.jsxs)(
                          "div",
                          {
                            className:
                              "flex items-baseline justify-between gap-2 text-[11px] leading-tight",
                            children: [
                              (0, import_jsx_runtime.jsx)("span", {
                                className: "text-muted-foreground",
                                children: label,
                              }),
                              (0, import_jsx_runtime.jsx)("span", {
                                className: "font-medium text-foreground tabular-nums",
                                children: feature.partyBreakdown[key].toLocaleString(),
                              }),
                            ],
                          },
                          key,
                        ),
                      ),
                    }),
                ],
              }),
            voterSource &&
              registeredVoters == null &&
              (0, import_jsx_runtime.jsx)("p", {
                className: "text-sm",
                children: "Registered voters: count unavailable in this map.",
              }),
            feature.parent &&
              (0, import_jsx_runtime.jsxs)("div", {
                className: "flex items-center gap-2 text-xs",
                children: [
                  (0, import_jsx_runtime.jsx)(MapPin, {
                    className: "w-3.5 h-3.5 text-muted-foreground",
                  }),
                  (0, import_jsx_runtime.jsx)("span", {
                    className: "text-muted-foreground",
                    children: "Within:",
                  }),
                  (0, import_jsx_runtime.jsxs)("span", {
                    className: "font-medium text-foreground",
                    children: ["Town of ", feature.parent],
                  }),
                ],
              }),
          ],
        }),
      (feature.population != null || voterSource) &&
        (0, import_jsx_runtime.jsxs)("footer", {
          "aria-label": "Data sources",
          className: "mt-3 border-t border-border",
          children: [
            feature.population != null &&
              (0, import_jsx_runtime.jsx)(SourceLink, {
                source: populationSource(feature),
                children: "Population source",
              }),
            voterSource &&
              (0, import_jsx_runtime.jsx)(SourceLink, {
                source: voterSource,
                children: "Voter registration source",
              }),
          ],
        }),
    ],
  });
}

// ── dissolveCountyOutline ──
// src/components/map/dissolveCountyOutline.js

var keyOf = (p) => `${p[0]},${p[1]}`;
function ringArea$1(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++)
    sum += ring[i][1] * ring[i + 1][0] - ring[i + 1][1] * ring[i][0];
  return Math.abs(sum / 2);
}
function dissolveOuterRing(municipalities) {
  if (!municipalities || !municipalities.length) return [];
  const counts = new Map();
  municipalities.forEach((m) => {
    (m.isMulti ? m.coordinates : [m.coordinates]).forEach((poly) => {
      const ring = poly && poly[0];
      if (!ring) return;
      for (let i = 0; i < ring.length - 1; i++) {
        const a = keyOf(ring[i]);
        const b = keyOf(ring[i + 1]);
        if (a === b) continue;
        const edge = a < b ? `${a}|${b}` : `${b}|${a}`;
        counts.set(edge, (counts.get(edge) || 0) + 1);
      }
    });
  });
  const adjacency = new Map();
  const link = (v, w) => {
    if (!adjacency.has(v)) adjacency.set(v, []);
    adjacency.get(v).push(w);
  };
  counts.forEach((count, edge) => {
    if (count !== 1) return;
    const [a, b] = edge.split("|");
    link(a, b);
    link(b, a);
  });
  const used = new Set();
  const edgeKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const rings = [];
  adjacency.forEach((_, start) => {
    let current = start;
    const ring = [start];
    while (true) {
      const next = (adjacency.get(current) || []).find((n) => !used.has(edgeKey(current, n)));
      if (!next) break;
      used.add(edgeKey(current, next));
      ring.push(next);
      current = next;
      if (current === start) break;
    }
    if (ring.length > 3 && ring[ring.length - 1] === start) rings.push(ring);
  });
  if (!rings.length) return [];
  return rings
    .map((ring) => ring.map((pt) => pt.split(",").map(Number)))
    .reduce((best, ring) => (ringArea$1(ring) > ringArea$1(best) ? ring : best));
}

// ── CountyOutline ──
// src/components/map/CountyOutline.jsx

var HALO = {
  color: "#ffffff",
  weight: 5,
  opacity: 0.75,
  fill: false,
};
var LINE = {
  color: "#6b7280",
  weight: 1.5,
  opacity: 0.9,
  fill: false,
  lineJoin: "round",
  lineCap: "round",
};
function CountyOutline({ municipalities }) {
  const ring = (0, import_react.useMemo)(() => dissolveOuterRing(municipalities), [municipalities]);
  if (!ring.length) return null;
  return (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, {
    children: [
      (0, import_jsx_runtime.jsx)(Polygon, {
        className: "county-casing",
        positions: ring,
        pathOptions: HALO,
        interactive: false,
      }),
      (0, import_jsx_runtime.jsx)(Polygon, {
        className: "county-edge",
        positions: ring,
        pathOptions: LINE,
        interactive: false,
      }),
    ],
  });
}

// ── labelPlacement ──
// src/components/map/labelPlacement.js

var M_PER_DEG_LAT = 110574;
var M_PER_DEG_LNG = 111320;
var cache = new WeakMap();
function makeProjection(refLat) {
  const sx = M_PER_DEG_LNG * Math.cos((refLat * Math.PI) / 180);
  return {
    to: ([lat, lng]) => [lng * sx, lat * M_PER_DEG_LAT],
    from: ([x, y]) => [y / M_PER_DEG_LAT, x / sx],
  };
}
function ringMetrics(ring) {
  let area2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const x0 = ring[j][0];
    const y0 = ring[j][1];
    const x1 = ring[i][0];
    const y1 = ring[i][1];
    const cross = x0 * y1 - x1 * y0;
    area2 += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  if (Math.abs(area2) < 1e-6) return null;
  return {
    area: Math.abs(area2) / 2,
    cx: cx / (3 * area2),
    cy: cy / (3 * area2),
  };
}
function outerRings(item) {
  if (!item.coordinates || !item.coordinates.length) return [];
  return (
    item.isMulti ? item.coordinates.map((poly) => poly && poly[0]) : [item.coordinates[0]]
  ).filter((ring) => ring && ring.length >= 3);
}
function segDistSq(px, py, ax, ay, bx, by) {
  let x = ax;
  let y = ay;
  const dx = bx - ax;
  const dy = by - ay;
  if (dx !== 0 || dy !== 0) {
    const t = ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy);
    if (t > 1) {
      x = bx;
      y = by;
    } else if (t > 0) {
      x += dx * t;
      y += dy * t;
    }
  }
  const ddx = px - x;
  const ddy = py - y;
  return ddx * ddx + ddy * ddy;
}
function pointToRingDist(x, y, ring) {
  let inside = false;
  let minSq = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const ax = ring[i][0];
    const ay = ring[i][1];
    const bx = ring[j][0];
    const by = ring[j][1];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    const d = segDistSq(x, y, ax, ay, bx, by);
    if (d < minSq) minSq = d;
  }
  const d = Math.sqrt(minSq);
  return inside ? d : -d;
}
function poleOfInaccessibility(ring, seed) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of ring) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  const cellSize = Math.min(maxX - minX, maxY - minY);
  if (!cellSize) return [seed.cx, seed.cy];
  const precision = cellSize / 150;
  const cells = [];
  const push = (x, y, size) => {
    const d = pointToRingDist(x, y, ring);
    cells.push({
      x,
      y,
      h: size,
      d,
      max: d + size * Math.SQRT2,
    });
  };
  const half = cellSize / 2;
  for (let x = minX; x < maxX; x += cellSize)
    for (let y = minY; y < maxY; y += cellSize) push(x + half, y + half, half);
  let best = {
    x: seed.cx,
    y: seed.cy,
    d: pointToRingDist(seed.cx, seed.cy, ring),
  };
  let guard = 0;
  while (cells.length && guard++ < 4e3) {
    let pick = 0;
    for (let i = 1; i < cells.length; i++) if (cells[i].max > cells[pick].max) pick = i;
    const cell = cells.splice(pick, 1)[0];
    if (cell.d > best.d) best = cell;
    if (cell.max - best.d <= precision) continue;
    const size = cell.h / 2;
    push(cell.x - size, cell.y - size, size);
    push(cell.x + size, cell.y - size, size);
    push(cell.x - size, cell.y + size, size);
    push(cell.x + size, cell.y + size, size);
  }
  return [best.x, best.y];
}
function getLabelPosition(item) {
  const rings = outerRings(item);
  if (!rings.length) return null;
  const key = item.coordinates;
  if (cache.has(key)) return cache.get(key);
  const proj = makeProjection(rings[0][0][0]);
  let best = null;
  for (const ring of rings) {
    const pts = ring.map(proj.to);
    const m = ringMetrics(pts);
    if (m && (!best || m.area > best.area))
      best = {
        ...m,
        pts,
      };
  }
  if (!best) return null;
  let xy = [best.cx, best.cy];
  if (pointToRingDist(best.cx, best.cy, best.pts) <= 0) xy = poleOfInaccessibility(best.pts, best);
  const position = proj.from(xy);
  cache.set(key, position);
  return position;
}

// ── useFullDistricts ──
// src/components/map/useFullDistricts.jsx

var LAYERS = {
  assembly: {
    field: "SLDL",
    name: (code) => `Assembly District ${Number(code)}`,
  },
  stateSenate: {
    field: "SLDU",
    name: (code) => `Senate District ${Number(code)}`,
  },
  congressional: {
    field: "CD119",
    name: (code) => `NY-${Number(code)} Congressional District`,
  },
};
function toLeaflet$1(coords) {
  if (!coords) return [];
  if (typeof coords[0] === "number") return [coords[1], coords[0]];
  return coords.map(toLeaflet$1);
}
function geomToLeaflet$1(feature) {
  const geom = feature.geometry;
  if (!geom) return null;
  if (geom.type === "Polygon")
    return {
      coordinates: toLeaflet$1(geom.coordinates),
      isMulti: false,
    };
  if (geom.type === "MultiPolygon")
    return {
      coordinates: geom.coordinates.map((p) => toLeaflet$1(p)),
      isMulti: true,
    };
  return null;
}
function fullDistricts(boundaries, key, cfg) {
  return (boundaries.statewide[key] || [])
    .map((f) => {
      const g = geomToLeaflet$1(f);
      const code = f.properties?.[cfg.field];
      if (!g || !code) return null;
      return {
        ...g,
        code,
        name: cfg.name(code),
      };
    })
    .filter(Boolean);
}
function useFullDistricts(boundaries, active) {
  const cache = (0, import_react.useMemo)(() => new Map(), [boundaries]);
  return Object.fromEntries(
    Object.entries(LAYERS).map(([key, cfg]) => {
      if (!boundaries || !active.includes(key)) return [key, []];
      if (!cache.has(key)) cache.set(key, fullDistricts(boundaries, key, cfg));
      return [key, cache.get(key)];
    }),
  );
}

// ── BroomeCountyMap ──
// src/components/map/BroomeCountyMap.jsx

function SetView({ target }) {
  const reduce = useReducedMotion();
  const map = useMap();
  (0, import_react.useEffect)(() => {
    if (target) map.setView([target.lat, target.lng], 15, { animate: !reduce });
    else map.setView(COUNTY_CENTER, 11);
  }, [map, target?.lat, target?.lng, reduce]);
  (0, import_react.useEffect)(() => {
    const observer = new ResizeObserver(() => map.invalidateSize({ animate: false }));
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}
var PIN_ICON = import_leaflet_src.default.divIcon({
  className: "",
  html: `<div style="
    margin:8px;width:28px;height:28px;border-radius:50% 50% 50% 0;
    background:#ef4444;border:3px solid #fff;
    box-shadow:0 2px 8px rgba(0,0,0,0.35);
    transform:rotate(-45deg);
    position:relative;
  ">
    <div style="
      width:8px;height:8px;background:#fff;border-radius:50%;
      position:absolute;top:50%;left:50%;
      transform:translate(-50%,-50%);
    "></div>
  </div>`,
  iconSize: [44, 44],
  iconAnchor: [22, 36],
  popupAnchor: [0, -30],
});
function makeLabelIcon(text, color) {
  const safe = text.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return import_leaflet_src.default.divIcon({
    className: "",
    html: `<div class="boundary-label" style="--boundary-color:${color}">${safe}</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}
var countyLabel = makeLabelIcon("Broome County", "#374151");
var LabelMarker = import_react.memo(function LabelMarker({ item }) {
  const pos = getLabelPosition(item);
  if (!pos) return null;
  return (0, import_jsx_runtime.jsx)(Marker, {
    position: pos,
    icon: makeLabelIcon(item.name, item.color),
    interactive: false,
  });
});
function ZoomTracker({ onZoom }) {
  useMapEvents({ zoomend: (e) => onZoom(e.target.getZoom()) });
  return null;
}
function MoveZoomControl() {
  const map = useMap();
  (0, import_react.useEffect)(() => {
    if (map.zoomControl) map.zoomControl.setPosition("bottomright");
  }, [map]);
  return null;
}
var PolygonFeature = import_react.memo(function PolygonFeature({
  item,
  opacity = 0.35,
  onClick,
  showLabel,
  layerKey,
}) {
  const handleClick = (0, import_react.useCallback)(
    () => onClick(item, layerKey),
    [item, onClick, layerKey],
  );
  const pathOptions = {
    color: item.color,
    fillColor: item.color,
    fillOpacity: opacity,
    weight: 1.5,
    opacity: 0.85,
  };
  const handlers = {
    click: handleClick,
    mouseover: (e) =>
      e.target.setStyle({
        fillOpacity: Math.min(opacity + 0.2, 0.75),
        weight: 2.5,
      }),
    mouseout: (e) =>
      e.target.setStyle({
        fillOpacity: opacity,
        weight: 1.5,
      }),
  };
  const tooltip = (0, import_jsx_runtime.jsxs)(Tooltip, {
    className: "custom-tooltip",
    direction: "top",
    offset: [0, -8],
    sticky: true,
    children: [
      (0, import_jsx_runtime.jsx)("p", {
        className: "font-semibold text-xs",
        children: item.name,
      }),
      item.population &&
        (0, import_jsx_runtime.jsxs)("p", {
          className: "text-[11px] text-gray-500",
          children: [
            "Population: ",
            item.population.toLocaleString(),
            item.densityLabel &&
              ` · ${item.densityLabel} (${item.densityScope || "Full district"})`,
          ],
        }),
      item.registeredVoters != null &&
        (0, import_jsx_runtime.jsxs)("p", {
          className: "text-[11px] text-gray-500",
          children: ["Registered voters: ", item.registeredVoters.toLocaleString()],
        }),
      item.type &&
        (0, import_jsx_runtime.jsx)("p", {
          className: "text-[11px] text-gray-400 capitalize",
          children: item.type,
        }),
      item.municipality &&
        (0, import_jsx_runtime.jsx)("p", {
          className: "text-[11px] text-gray-400",
          children: item.municipality,
        }),
    ],
  });
  if (item.isMulti)
    return (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, {
      children: [
        item.coordinates.map((poly, i) =>
          (0, import_jsx_runtime.jsx)(
            Polygon,
            {
              positions: poly,
              pathOptions,
              eventHandlers: handlers,
              children: tooltip,
            },
            `${item.name}-${i}`,
          ),
        ),
        showLabel && (0, import_jsx_runtime.jsx)(LabelMarker, { item }),
      ],
    });
  return (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, {
    children: [
      (0, import_jsx_runtime.jsx)(Polygon, {
        positions: item.coordinates,
        pathOptions,
        eventHandlers: handlers,
        children: tooltip,
      }),
      showLabel && (0, import_jsx_runtime.jsx)(LabelMarker, { item }),
    ],
  });
});
var LABEL_MIN_ZOOM = {
  congressional: 9,
  stateSenate: 9,
  assembly: 10,
  council: 13,
  legislative: 11,
  municipalities: 11,
  villages: 11,
  schoolDistricts: 10,
  electionDistricts: 12,
};
function LayerRenderer({ data, layerKey, activeLayers, opacity, onClick, zoom }) {
  if (!activeLayers.includes(layerKey)) return null;
  const showLabel = zoom >= (LABEL_MIN_ZOOM[layerKey] ?? 11);
  return data.map((item) =>
    (0, import_jsx_runtime.jsx)(
      PolygonFeature,
      {
        item,
        opacity,
        onClick,
        showLabel,
        layerKey,
      },
      item.geoid || item.name,
    ),
  );
}
var FullDistrict = import_react.memo(function FullDistrict({
  item,
  source,
  opacity,
  onClick,
  showLabel,
  layerKey,
}) {
  const feature = source || item;
  const color = source?.color || "#64748b";
  const handleClick = (0, import_react.useCallback)(
    () => onClick(feature, layerKey),
    [feature, onClick, layerKey],
  );
  const pathOptions = {
    color,
    fillColor: color,
    fillOpacity: opacity,
    weight: 1.5,
    opacity: 0.85,
  };
  const hover = Math.min(opacity + 0.2, 0.75);
  const handlers = {
    click: handleClick,
    mouseover: (e) =>
      e.target.setStyle({
        fillOpacity: hover,
        weight: 2.5,
      }),
    mouseout: (e) =>
      e.target.setStyle({
        fillOpacity: opacity,
        weight: 1.5,
      }),
  };
  const parts = item.isMulti ? item.coordinates : [item.coordinates];
  return (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, {
    children: [
      parts.map((poly, i) =>
        (0, import_jsx_runtime.jsx)(
          Polygon,
          {
            positions: poly,
            pathOptions,
            eventHandlers: handlers,
            children: (0, import_jsx_runtime.jsxs)(Tooltip, {
              className: "custom-tooltip",
              direction: "top",
              offset: [0, -8],
              sticky: true,
              children: [
                (0, import_jsx_runtime.jsx)("p", {
                  className: "font-semibold text-xs",
                  children: feature.name,
                }),
                feature.population &&
                  (0, import_jsx_runtime.jsxs)("p", {
                    className: "text-[11px] text-gray-500",
                    children: [
                      "Population: ",
                      feature.population.toLocaleString(),
                      feature.densityLabel && ` · ${feature.densityLabel} (full district)`,
                    ],
                  }),
                feature.registeredVoters != null &&
                  (0, import_jsx_runtime.jsxs)("p", {
                    className: "text-[11px] text-gray-500",
                    children: ["Registered voters: ", feature.registeredVoters.toLocaleString()],
                  }),
              ],
            }),
          },
          `${item.code}-${i}`,
        ),
      ),
      showLabel && (0, import_jsx_runtime.jsx)(LabelMarker, { item: feature }),
    ],
  });
});
function FullDistrictLayer({ items, layerData, layerKey, activeLayers, opacity, onClick, zoom }) {
  if (!activeLayers.includes(layerKey) || !items.length) return null;
  const byName = Object.fromEntries(layerData.map((i) => [i.name, i]));
  const showLabel = zoom >= (LABEL_MIN_ZOOM[layerKey] ?? 11);
  return items.map((item) =>
    (0, import_jsx_runtime.jsx)(
      FullDistrict,
      {
        item,
        source: byName[item.name],
        opacity,
        onClick,
        showLabel,
        layerKey,
      },
      item.code,
    ),
  );
}
function BroomeCountyMap({
  activeLayers,
  searchResult,
  layers,
  boundaries,
  selectedFeature,
  onSelect,
  onClose,
}) {
  const [zoom, setZoom] = (0, import_react.useState)(11);
  const fullDistricts = useFullDistricts(boundaries, activeLayers);
  const outline = (0, import_react.useMemo)(
    () =>
      !boundaries
        ? []
        : [...boundaries.towns, ...boundaries.villages].map(({ geometry }) => ({
            isMulti: true,
            coordinates: (geometry.type === "Polygon"
              ? [geometry.coordinates]
              : geometry.coordinates
            ).map((poly) => poly.map((ring) => ring.map(([lon, lat]) => [lat, lon]))),
          })),
    [boundaries],
  );
  return (0, import_jsx_runtime.jsxs)("div", {
    className: "relative w-full h-full",
    children: [
      (0, import_jsx_runtime.jsxs)(MapContainer, {
        center: COUNTY_CENTER,
        zoom: 11,
        className: "w-full h-full",
        attributionControl: false,
        children: [
          (0, import_jsx_runtime.jsx)(MoveZoomControl, {}),
          (0, import_jsx_runtime.jsx)(SetView, { target: searchResult }),
          (0, import_jsx_runtime.jsx)(ZoomTracker, { onZoom: setZoom }),
          (0, import_jsx_runtime.jsx)(TileLayer, {
            url: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
            attribution: "© Esri, HERE, Garmin, © OpenStreetMap contributors",
            maxZoom: 16,
          }),
          (0, import_jsx_runtime.jsx)(FullDistrictLayer, {
            items: fullDistricts.congressional,
            layerData: layers.congressional,
            layerKey: "congressional",
            activeLayers,
            opacity: 0.1,
            onClick: onSelect,
            zoom,
          }),
          (0, import_jsx_runtime.jsx)(FullDistrictLayer, {
            items: fullDistricts.stateSenate,
            layerData: layers.stateSenate,
            layerKey: "stateSenate",
            activeLayers,
            opacity: 0.15,
            onClick: onSelect,
            zoom,
          }),
          (0, import_jsx_runtime.jsx)(FullDistrictLayer, {
            items: fullDistricts.assembly,
            layerData: layers.assembly,
            layerKey: "assembly",
            activeLayers,
            opacity: 0.18,
            onClick: onSelect,
            zoom,
          }),
          (0, import_jsx_runtime.jsx)(LayerRenderer, {
            data: layers.legislative,
            layerKey: "legislative",
            activeLayers,
            opacity: 0.28,
            onClick: onSelect,
            zoom,
          }),
          (0, import_jsx_runtime.jsx)(LayerRenderer, {
            data: layers.municipalities,
            layerKey: "municipalities",
            activeLayers,
            opacity: 0.38,
            onClick: onSelect,
            zoom,
          }),
          (0, import_jsx_runtime.jsx)(LayerRenderer, {
            data: layers.villages,
            layerKey: "villages",
            activeLayers,
            opacity: 0.5,
            onClick: onSelect,
            zoom,
          }),
          (0, import_jsx_runtime.jsx)(LayerRenderer, {
            data: layers.schoolDistricts,
            layerKey: "schoolDistricts",
            activeLayers,
            opacity: 0.32,
            onClick: onSelect,
            zoom,
          }),
          (0, import_jsx_runtime.jsx)(LayerRenderer, {
            data: layers.council,
            layerKey: "council",
            activeLayers,
            opacity: 0.36,
            onClick: onSelect,
            zoom,
          }),
          (0, import_jsx_runtime.jsx)(LayerRenderer, {
            data: layers.electionDistricts,
            layerKey: "electionDistricts",
            activeLayers,
            opacity: 0.3,
            onClick: onSelect,
            zoom,
          }),
          (0, import_jsx_runtime.jsx)(CountyOutline, { municipalities: outline }),
          outline.length > 0 &&
            activeLayers.length === 0 &&
            (0, import_jsx_runtime.jsx)(Marker, {
              position: COUNTY_CENTER,
              icon: countyLabel,
              interactive: false,
              keyboard: false,
            }),
          searchResult &&
            (0, import_jsx_runtime.jsx)(Marker, {
              title: "Search result",
              position: [searchResult.lat, searchResult.lng],
              icon: PIN_ICON,
              children: (0, import_jsx_runtime.jsx)(Popup, {
                children: (0, import_jsx_runtime.jsx)("div", {
                  className: "text-xs font-medium",
                  children: searchResult.display,
                }),
              }),
            }),
        ],
      }),
      (0, import_jsx_runtime.jsx)(AnimatePresence, {
        children:
          selectedFeature &&
          (0, import_jsx_runtime.jsx)(FeaturePopup, {
            feature: selectedFeature,
            onClose,
          }),
      }),
    ],
  });
}

// ── LayerControls ──
// src/components/map/LayerControls.jsx

function LayerControls({ activeLayers, onToggleLayer }) {
  return (0, import_jsx_runtime.jsx)("div", {
    className: "space-y-1",
    children: Object.entries(LAYER_CONFIG).map(([key, config], index) => {
      const Icon = LAYER_ICONS[config.icon];
      const isActive = activeLayers.includes(key);
      return (0, import_jsx_runtime.jsx)(
        motion.div,
        {
          initial: {
            opacity: 0,
            x: -10,
          },
          animate: {
            opacity: 1,
            x: 0,
          },
          transition: {
            duration: 0.15,
            delay: index * 0.014,
          },
          children: (0, import_jsx_runtime.jsxs)("button", {
            "aria-pressed": isActive,
            onClick: () => onToggleLayer(key),
            className: `w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group ${isActive ? "bg-primary/10 border border-primary/20" : "hover:bg-muted/60 border border-transparent"}`,
            children: [
              (0, import_jsx_runtime.jsx)("div", {
                className: `p-1.5 rounded-md transition-colors ${isActive ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`,
                children: (0, import_jsx_runtime.jsx)(Icon, { className: "w-3.5 h-3.5" }),
              }),
              (0, import_jsx_runtime.jsxs)("div", {
                className: "flex-1 text-left",
                children: [
                  (0, import_jsx_runtime.jsx)("p", {
                    className: `text-sm font-medium leading-tight ${isActive ? "text-foreground" : "text-muted-foreground"}`,
                    children: config.label,
                  }),
                  (0, import_jsx_runtime.jsx)("p", {
                    className: "text-[11px] text-muted-foreground/70 leading-tight mt-0.5",
                    children: config.description,
                  }),
                ],
              }),
              (0, import_jsx_runtime.jsx)("span", {
                "aria-hidden": "true",
                className: "layer-switch",
              }),
            ],
          }),
        },
        key,
      );
    }),
  });
}

// ── colorSchemes ──
// src/components/map/colorSchemes.js

var COLOR_SCHEMES = [
  {
    key: "random",
    label: "Random",
  },
  {
    key: "population",
    label: "By population size",
  },
  {
    key: "density",
    label: "By population density",
  },
  {
    key: "political",
    label: "By political leaning",
  },
];
var SCHEME_HINTS = {
  random: "Every boundary gets its own color",
  population: "Light = smaller population, dark = larger",
  density:
    "Darker blue means more residents per mi² within each layer. Gray means no resident count.",
  political: "Red = Conservative, blue = Liberal",
};
var NO_DATA = "#94a3b8";
var CONSERVATIVE = [220, 38, 38];
var LIBERAL = [37, 99, 235];
var EVEN = [124, 58, 237];
function toHex(channels) {
  return `#${channels.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
}
function mix(from, to, t) {
  return toHex(from.map((c, i) => c + (to[i] - c) * t));
}
function hslToHex(h, s, l) {
  const sat = s / 100;
  const lig = l / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n) => lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return toHex([f(0) * 255, f(8) * 255, f(4) * 255]);
}
function populationColor(t) {
  return hslToHex(210, 12 + t * 68, 80 - t * 52);
}
function easeFromCentre(t) {
  return Math.sign(t) * Math.pow(Math.abs(t), 0.45);
}
function leaningColor(share) {
  const t = easeFromCentre((share - 0.5) * 2);
  return t >= 0 ? mix(EVEN, LIBERAL, t) : mix(EVEN, CONSERVATIVE, -t);
}
function leanShare(item) {
  const b = item.partyBreakdown;
  if (!b) return null;
  const conservative = (b.rep || 0) + (b.con || 0);
  const liberal = (b.dem || 0) + (b.wor || 0);
  const both = conservative + liberal;
  return both ? liberal / both : null;
}
function applyColorScheme(items, scheme) {
  if (!items || scheme === "random" || !items.length) return items;
  if (scheme === "density") {
    const values = items.filter((item) => item.density > 0).map((item) => Math.log(item.density));
    if (!values.length)
      return items.map((item) => ({
        ...item,
        color: NO_DATA,
      }));
    const low = Math.min(...values);
    const high = Math.max(...values);
    return items.map((item) => ({
      ...item,
      color:
        item.density > 0
          ? populationColor(high === low ? 1 : (Math.log(item.density) - low) / (high - low))
          : NO_DATA,
    }));
  }
  if (scheme === "population") {
    const counts = items.map((i) => i.population).filter((p) => p > 0);
    if (!counts.length) return items;
    const min = Math.min(...counts);
    const max = Math.max(...counts);
    return items.map((item) => {
      if (!item.population)
        return {
          ...item,
          color: NO_DATA,
        };
      const t = max === min ? 1 : (item.population - min) / (max - min);
      return {
        ...item,
        color: populationColor(t),
      };
    });
  }
  if (scheme === "political") {
    if (!items.some((i) => leanShare(i) != null)) return items;
    return items.map((item) => {
      const share = leanShare(item);
      return {
        ...item,
        color: share == null ? NO_DATA : leaningColor(share),
      };
    });
  }
  return items;
}

// ── MapLegend ──
// src/components/map/MapLegend.jsx

var LAYER_KEYS = [
  {
    key: "municipalities",
    dataKey: "municipalities",
  },
  {
    key: "villages",
    dataKey: "villages",
  },
  {
    key: "schoolDistricts",
    dataKey: "schoolDistricts",
  },
  {
    key: "electionDistricts",
    dataKey: "electionDistricts",
  },
  {
    key: "council",
    dataKey: "council",
  },
  {
    key: "legislative",
    dataKey: "legislative",
  },
  {
    key: "congressional",
    dataKey: "congressional",
  },
  {
    key: "stateSenate",
    dataKey: "stateSenate",
  },
  {
    key: "assembly",
    dataKey: "assembly",
  },
];
function MapLegend({ activeLayers, layerData, colorScheme, onColorSchemeChange, open, setOpen }) {
  const items = [];
  for (const { key, dataKey } of LAYER_KEYS) {
    if (!activeLayers.includes(key)) continue;
    (layerData[dataKey] || []).forEach((item) => {
      items.push({
        name: item.name,
        color: item.color,
        densityLabel: item.densityLabel,
        pop: item.population || item.registeredVoters || null,
      });
    });
  }
  items.sort((a, b) => a.name.localeCompare(b.name, void 0, { numeric: true }));
  return (0, import_jsx_runtime.jsxs)("div", {
    className:
      "map-legend absolute top-4 right-4 z-[900] w-60 bg-card/95 backdrop-blur-sm border border-border rounded-lg shadow-lg overflow-hidden",
    children: [
      (0, import_jsx_runtime.jsxs)("div", {
        className: "px-3 py-2 border-b border-border",
        children: [
          (0, import_jsx_runtime.jsxs)("div", {
            className: "flex items-center gap-2 mb-1.5",
            children: [
              (0, import_jsx_runtime.jsx)(Palette, {
                className: "w-3.5 h-3.5 text-muted-foreground",
              }),
              (0, import_jsx_runtime.jsx)("label", {
                htmlFor: "boundary-colors",
                className: "text-xs font-semibold text-muted-foreground uppercase tracking-wider",
                children: "Boundary Colors",
              }),
            ],
          }),
          (0, import_jsx_runtime.jsx)("select", {
            id: "boundary-colors",
            "aria-describedby": "boundary-color-hint",
            className:
              "block w-full h-8 rounded-md border border-input bg-background px-2 text-xs text-foreground cursor-pointer",
            value: colorScheme,
            onChange: (event) => onColorSchemeChange(event.target.value),
            children: COLOR_SCHEMES.map((scheme) =>
              (0, import_jsx_runtime.jsx)(
                "option",
                {
                  value: scheme.key,
                  children: scheme.label,
                },
                scheme.key,
              ),
            ),
          }),
          (0, import_jsx_runtime.jsx)("p", {
            id: "boundary-color-hint",
            className: "mt-1.5 text-[10px] text-muted-foreground leading-snug",
            children: SCHEME_HINTS[colorScheme],
          }),
        ],
      }),
      items.length > 0 &&
        (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, {
          children: [
            (0, import_jsx_runtime.jsxs)("button", {
              "aria-expanded": open,
              "aria-label": open ? "Collapse legend" : "Expand legend",
              onClick: () => setOpen((o) => !o),
              className:
                "w-full flex items-center gap-2 px-3 py-2 hover:bg-muted/60 transition-colors",
              children: [
                (0, import_jsx_runtime.jsx)(List, {
                  className: "w-3.5 h-3.5 text-muted-foreground",
                }),
                (0, import_jsx_runtime.jsx)("span", {
                  className: "text-xs font-semibold text-muted-foreground uppercase tracking-wider",
                  children: "Legend",
                }),
                (0, import_jsx_runtime.jsx)("span", {
                  className: "ml-auto text-[10px] text-muted-foreground/70 tabular-nums",
                  children: items.length,
                }),
                (0, import_jsx_runtime.jsx)(ChevronDown, {
                  className: cn(
                    "w-3.5 h-3.5 text-muted-foreground transition-transform",
                    open && "rotate-180",
                  ),
                }),
              ],
            }),
            (0, import_jsx_runtime.jsx)(AnimatePresence, {
              initial: false,
              children:
                open &&
                (0, import_jsx_runtime.jsx)(motion.div, {
                  initial: {
                    height: 0,
                    opacity: 0,
                  },
                  animate: {
                    height: "auto",
                    opacity: 1,
                  },
                  exit: {
                    height: 0,
                    opacity: 0,
                  },
                  transition: {
                    duration: 0.2,
                    ease: "easeInOut",
                  },
                  className: "overflow-hidden",
                  children: (0, import_jsx_runtime.jsx)("div", {
                    className:
                      "legend-list max-h-[50vh] overflow-y-auto px-2 pb-2 pt-1 space-y-0.5",
                    children: items.map((item, i) =>
                      (0, import_jsx_runtime.jsxs)(
                        "div",
                        {
                          className: "legend-row flex items-center gap-2 px-1 py-0.5",
                          children: [
                            (0, import_jsx_runtime.jsx)("div", {
                              className: "w-3 h-3 rounded-sm flex-shrink-0 border border-black/10",
                              style: {
                                backgroundColor: item.color,
                                opacity: 0.85,
                              },
                            }),
                            (0, import_jsx_runtime.jsx)("span", {
                              className:
                                "text-xs text-muted-foreground truncate flex-1 leading-tight",
                              title: item.name,
                              children: item.name,
                            }),
                            (item.pop || colorScheme === "density") &&
                              (0, import_jsx_runtime.jsx)("span", {
                                className:
                                  "text-[10px] text-muted-foreground/50 tabular-nums flex-shrink-0",
                                children:
                                  colorScheme === "density"
                                    ? item.densityLabel || "N/A"
                                    : item.pop.toLocaleString(),
                              }),
                          ],
                        },
                        item.name + i,
                      ),
                    ),
                  }),
                }),
            }),
          ],
        }),
    ],
  });
}

// ── residentDensity ──
// src/components/map/residentDensity.js

function mappedArea(feature) {
  const radians = Math.PI / 180;
  const radiusMiles = 3958.76;
  const ringArea = (ring) => {
    let sum = 0;
    for (let i = 1; i < ring.length; i++) {
      const [lon, lat] = ring[i];
      const [prevLon, prevLat] = ring[i - 1];
      sum += (lon - prevLon) * radians * (Math.sin(lat * radians) + Math.sin(prevLat * radians));
    }
    return (Math.abs(sum) * radiusMiles ** 2) / 2;
  };
  const { type, coordinates } = feature.geometry;
  return (type === "Polygon" ? [coordinates] : coordinates).reduce(
    (total, [outer, ...holes]) =>
      total + ringArea(outer) - holes.reduce((sum, hole) => sum + ringArea(hole), 0),
    0,
  );
}
function residentDensity(boundaries, layer, key, population) {
  if (!population) return {};
  const field = {
    assembly: "SLDL",
    stateSenate: "SLDU",
    congressional: "CD119",
  }[layer];
  const feature = (field ? boundaries.statewide[layer] : boundaries[layer]).find(
    ({ properties }) =>
      field || layer === "legislative"
        ? Number(properties[field || "DISTRICT"]) === Number(key)
        : properties.FULLNAME === key,
  );
  if (!feature) return {};
  let area = mappedArea(feature);
  if (layer === "towns" && feature.properties.TYPE === "T") {
    for (const village of boundaries.villages)
      if (Math.floor(village.properties.SWIS / 100) === Math.floor(feature.properties.SWIS / 100))
        area += mappedArea(village);
  }
  if (!(area > 0)) return {};
  const density = population / area;
  const scope = field
    ? "Full district"
    : key === "Village of Deposit"
      ? "Broome portion"
      : "Mapped area";
  return {
    density,
    densityLabel: "≈" + density.toLocaleString(void 0, { maximumFractionDigits: 1 }) + "/mi²",
    densityScope: scope,
    densityNote: scope + " · " + area.toFixed(2) + " mi² including water",
  };
}

// ── schoolPopulation ──
// src/components/map/schoolPopulation.js

var schoolProfiles = {
  AFTON: [
    3656,
    47,
    "https://censusreporter.org/profiles/97000US3602400-afton-central-school-district-ny/",
  ],
  "BAINBRIDGE-GUILFORD": [
    5562,
    52.5,
    "https://censusreporter.org/profiles/97000US3603810-bainbridge-guilford-central-school-district-ny/",
  ],
  BINGHAMTON: [
    48549,
    4111,
    "https://censusreporter.org/profiles/97000US3604870-binghamton-city-school-district-ny/",
  ],
  "CHENANGO FORKS": [
    9181,
    162.7,
    "https://censusreporter.org/profiles/97000US3607260-chenango-forks-central-school-district-ny/",
  ],
  "CHENANGO VALLEY": [
    12305,
    544.5,
    "https://censusreporter.org/profiles/97000US3607290-chenango-valley-central-school-district-ny/",
  ],
  CINCINNATUS: [
    3187,
    22.1,
    "https://censusreporter.org/profiles/97000US3607560-cincinnatus-central-school-district-ny/",
  ],
  DEPOSIT: [
    2959,
    25,
    "https://censusreporter.org/profiles/97000US3609060-deposit-central-school-district-ny/",
  ],
  GREENE: [
    6506,
    50.5,
    "https://censusreporter.org/profiles/97000US3612750-greene-central-school-district-ny/",
  ],
  HARPURSVILLE: [
    4264,
    46.6,
    "https://censusreporter.org/profiles/97000US3613710-harpursville-central-school-district-ny/",
  ],
  "JOHNSON CITY": [
    18797,
    860.6,
    "https://censusreporter.org/profiles/97000US3615900-johnson-city-central-school-district-ny/",
  ],
  "MAINE-ENDWELL": [
    14357,
    289.3,
    "https://censusreporter.org/profiles/97000US3618150-maine-endwell-central-school-district-ny/",
  ],
  MARATHON: [
    4696,
    44.5,
    "https://censusreporter.org/profiles/97000US3618450-marathon-central-school-district-ny/",
  ],
  "NEWARK VALLEY": [
    7417,
    51.7,
    "https://censusreporter.org/profiles/97000US3620670-newark-valley-central-school-district-ny/",
  ],
  "SOUTH MOUNTAIN": [469, 657, "https://www.prisonpolicy.org/origin/ny/2020/school.html"],
  "SUSQUEHANNA VALLEY": [
    9821,
    159.6,
    "https://censusreporter.org/profiles/97000US3628380-susquehanna-valley-central-school-district-ny/",
  ],
  "UNION-ENDICOTT": [
    30950,
    1061.2,
    "https://censusreporter.org/profiles/97000US3610710-union-endicott-central-school-district-ny/",
  ],
  VESTAL: [
    34695,
    674.7,
    "https://censusreporter.org/profiles/97000US3629610-vestal-central-school-district-ny/",
  ],
  "WHITNEY POINT": [
    8568,
    61.6,
    "https://censusreporter.org/profiles/97000US3631380-whitney-point-central-school-district-ny/",
  ],
  WINDSOR: [
    10417,
    88.8,
    "https://censusreporter.org/profiles/97000US3602730-windsor-central-school-district-ny/",
  ],
};
function schoolStats(name) {
  const row = schoolProfiles[name];
  if (!row) return {};
  const [population, density, profileUrl] = row;
  const approximate = name === "SOUTH MOUNTAIN";
  return {
    population,
    density,
    profileUrl,
    populationNote: approximate ? "2020 Census" : "ACS 2020–24",
    densityLabel: (approximate ? "≈" : "") + density.toLocaleString() + "/mi²",
  };
}

// ── population ──
// src/components/map/population.js

var POP_NOTE = "2020 census";
var ACS_NOTE = "2024 est.";
var MUNICIPALITY_POP_2020 = {
  "Town of Barker": 2509,
  "City of Binghamton": 47934,
  "Town of Binghamton": 4652,
  "Town of Chenango": 10934,
  "Town of Colesville": 4868,
  "Town of Conklin": 5008,
  "Town of Dickinson": 5100,
  "Town of Fenton": 6454,
  "Town of Kirkwood": 5481,
  "Town of Lisle": 2691,
  "Town of Maine": 5168,
  "Town of Nanticoke": 1581,
  "Town of Sanford": 2239,
  "Town of Triangle": 2809,
  "Town of Union": 56138,
  "Town of Vestal": 29313,
  "Town of Windsor": 5804,
  "Village of Deposit": 728,
  "Village of Johnson City": 15343,
  "Village of Lisle": 348,
  "Village of Port Dickinson": 1699,
  "Village of Whitney Point": 960,
  "Village of Windsor": 907,
  "Village of Endicott": 13519,
};
var DISTRICT_POP = {
  legislative: {
    note: POP_NOTE,
    values: {
      1: 12595,
      2: 12029,
      3: 11948,
      4: 14660,
      5: 12330,
      6: 13021,
      7: 13986,
      8: 14198,
      9: 12196,
      10: 12513,
      11: 12809,
      12: 13902,
      13: 14296,
      14: 14267,
      15: 13933,
    },
  },
  congressional: {
    note: ACS_NOTE,
    values: { 19: 774788 },
  },
  stateSenate: {
    note: ACS_NOTE,
    values: {
      51: 324483,
      52: 316514,
    },
  },
  assembly: {
    note: ACS_NOTE,
    values: {
      121: 130510,
      123: 133207,
      124: 132819,
      131: 137133,
    },
  },
};
function getDistrictPopulation(layerKey, district) {
  const { note, values } = DISTRICT_POP[layerKey] || {};
  const population = values?.[Number(district)];
  return population
    ? {
        population,
        populationNote: note,
      }
    : {};
}

// ── mergeBoundaries ──
// src/components/map/mergeBoundaries.js

var SNAP = 1e-5;
var MIN_AREA = 1e-6;
var pointKey = (p) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`;
var edgeKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
function ringArea(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++)
    sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  return Math.abs(sum / 2);
}
function nodeRing(ring, points) {
  const out = [];
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i];
    const b = ring[i + 1];
    out.push(a);
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len2 = dx * dx + dy * dy;
    if (!len2) continue;
    const inserts = [];
    for (const p of points) {
      const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2;
      if (t <= 1e-9 || t >= 1 - 1e-9) continue;
      const px = a[0] + dx * t;
      const py = a[1] + dy * t;
      if (Math.hypot(p[0] - px, p[1] - py) <= SNAP)
        inserts.push({
          t,
          point: [px, py],
        });
    }
    inserts.sort((m, n) => m.t - n.t).forEach((m) => out.push(m.point));
  }
  out.push(ring[ring.length - 1]);
  return out;
}
function mergeRings(rings) {
  const usable = (rings || []).filter((r) => r && r.length >= 4);
  if (!usable.length) return [];
  const points = usable.flat();
  const noded = usable.map((ring) => nodeRing(ring, points));
  const counts = new Map();
  noded.forEach((ring) => {
    for (let i = 0; i < ring.length - 1; i++) {
      const a = pointKey(ring[i]);
      const b = pointKey(ring[i + 1]);
      if (a === b) continue;
      const edge = edgeKey(a, b);
      counts.set(edge, (counts.get(edge) || 0) + 1);
    }
  });
  const adjacency = new Map();
  counts.forEach((count, edge) => {
    if (count % 2 === 0) return;
    const [a, b] = edge.split("|");
    if (!adjacency.has(a)) adjacency.set(a, []);
    if (!adjacency.has(b)) adjacency.set(b, []);
    adjacency.get(a).push(b);
    adjacency.get(b).push(a);
  });
  const used = new Set();
  const out = [];
  adjacency.forEach((_, start) => {
    let current = start;
    const ring = [start];
    while (true) {
      const next = (adjacency.get(current) || []).find((n) => !used.has(edgeKey(current, n)));
      if (!next) break;
      used.add(edgeKey(current, next));
      ring.push(next);
      current = next;
      if (current === start) break;
    }
    if (ring.length > 3 && ring[ring.length - 1] === start)
      out.push(ring.map((p) => p.split(",").map(Number)));
  });
  return out.filter((r) => ringArea(r) >= MIN_AREA);
}

// ── useBroomeData ──
// src/components/map/useBroomeData.jsx

function enrollmentFields(enrollment, note = ENROLLMENT_NOTE) {
  return {
    registeredVoters: enrollment ? enrollment.total : null,
    partyBreakdown: enrollment,
    enrollmentNote: note,
  };
}
function titleCase(name) {
  return String(name)
    .toLowerCase()
    .replace(/(^|[\s-])([a-z])/g, (_, gap, letter) => gap + letter.toUpperCase());
}
function toLeaflet(coords) {
  if (!coords) return [];
  if (typeof coords[0] === "number") return [coords[1], coords[0]];
  return coords.map(toLeaflet);
}
function geomToLeaflet(feature) {
  const geom = feature.geometry;
  if (!geom) return null;
  if (geom.type === "Polygon")
    return {
      coords: toLeaflet(geom.coordinates),
      isMulti: false,
    };
  if (geom.type === "MultiPolygon")
    return {
      coords: geom.coordinates.map((p) => toLeaflet(p)),
      isMulti: true,
    };
  return null;
}
function allRings(feature) {
  const geom = feature.geometry;
  if (!geom) return [];
  return (geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates)
    .flat()
    .filter((r) => r && r.length >= 3);
}
function ringCentroid(ring) {
  let area = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const f = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    area += f;
    cx += (ring[j][0] + ring[i][0]) * f;
    cy += (ring[j][1] + ring[i][1]) * f;
  }
  area *= 0.5;
  if (!area) return ring[0];
  return [cx / (6 * area), cy / (6 * area)];
}
function pointInRing([x, y], ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function ringDistance([x, y], ring) {
  let best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i];
    const [bx, by] = ring[j];
    const dx = bx - ax;
    const dy = by - ay;
    let t = dx || dy ? ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy) : 0;
    t = Math.max(0, Math.min(1, t));
    const d = Math.hypot((x - (ax + dx * t)) * 84.5, (y - (ay + dy * t)) * 111);
    if (d < best) best = d;
  }
  return best;
}
var MUN_COLORS = {
  C: "#0891b2",
  T: [
    "#059669",
    "#7c3aed",
    "#dc2626",
    "#ea580c",
    "#0d9488",
    "#b91c1c",
    "#ca8a04",
    "#9333ea",
    "#2563eb",
    "#16a34a",
    "#e11d48",
    "#0ea5e9",
    "#f59e0b",
    "#8b5cf6",
    "#f43f5e",
    "#14b8a6",
    "#0369a1",
    "#d97706",
  ],
};
var VILLAGE_COLORS = ["#0072ce", "#d94801", "#00875a", "#8b36cf", "#d41464", "#ce9400", "#008fa8"];
for (let i = VILLAGE_COLORS.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [VILLAGE_COLORS[i], VILLAGE_COLORS[j]] = [VILLAGE_COLORS[j], VILLAGE_COLORS[i]];
}
var SCHOOL_COLORS = [
  "#0f766e",
  "#7e22ce",
  "#b45309",
  "#1d4ed8",
  "#be123c",
  "#15803d",
  "#a16207",
  "#4f46e5",
  "#c2410c",
  "#0e7490",
  "#9333ea",
  "#ca8a04",
  "#2563eb",
  "#db2777",
  "#059669",
  "#7c2d12",
  "#0891b2",
  "#6d28d9",
  "#b91c1c",
];
var DISTRICT_COLORS = [
  "#ef4444",
  "#f97316",
  "#eab308",
  "#84cc16",
  "#22c55e",
  "#10b981",
  "#06b6d4",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#a855f7",
  "#d946ef",
  "#ec4899",
  "#f43f5e",
  "#fb7185",
  "#38bdf8",
  "#4ade80",
  "#facc15",
  "#fb923c",
];
function buildMunicipalities(boundaries) {
  const towns = boundaries.towns
    .map((f) => {
      const rings = allRings(f);
      return rings.length
        ? {
            props: f.properties,
            rings,
          }
        : null;
    })
    .filter(Boolean);
  boundaries.villages.forEach((f) => {
    const rings = allRings(f);
    if (!rings.length) return;
    const centre = ringCentroid(rings[0]);
    let host = towns.find((t) => t.rings.some((r) => pointInRing(centre, r)));
    if (!host) {
      let closest = Infinity;
      towns.forEach((t) => {
        t.rings.forEach((r) => {
          const d = ringDistance(centre, r);
          if (d < closest) {
            closest = d;
            host = t;
          }
        });
      });
      if (closest >= 2) host = null;
    }
    if (host) host.rings.push(...rings);
  });
  let townIdx = 0;
  return towns
    .map(({ props, rings }) => {
      const type = props.TYPE || "T";
      let color;
      if (type === "C") color = MUN_COLORS.C;
      else {
        color = MUN_COLORS.T[townIdx % MUN_COLORS.T.length];
        townIdx++;
      }
      const name = props.FULLNAME || "Unknown";
      const municipality = type === "C" ? "City" : name.replace("Town of ", "");
      return {
        name,
        type: type === "C" ? "city" : "town",
        ...enrollmentFields(getMunicipalityEnrollment(municipality)),
        ...residentDensity(boundaries, "towns", name, MUNICIPALITY_POP_2020[name]),
        population: MUNICIPALITY_POP_2020[name] ?? null,
        populationNote: POP_NOTE,
        color,
        coordinates: mergeRings(rings).map((r) => [toLeaflet(r)]),
        isMulti: true,
        geoid: props.SWIS || props.FULLNAME,
      };
    })
    .sort(
      (a, b) =>
        Number(a.type === "city") - Number(b.type === "city") || a.name.localeCompare(b.name),
    );
}
function buildVillages(boundaries) {
  return boundaries.villages
    .map((f, i) => {
      const props = f.properties;
      const g = geomToLeaflet(f);
      if (!g) return null;
      const name = props.FULLNAME || "Village";
      return {
        name,
        type: "village",
        ...enrollmentFields(
          getEnrollment("villages", name),
          ESTIMATED_VILLAGES.has(name) ? VILLAGE_ESTIMATE_NOTE : ENROLLMENT_NOTE,
        ),
        ...residentDensity(boundaries, "villages", name, MUNICIPALITY_POP_2020[name]),
        population: MUNICIPALITY_POP_2020[name] ?? null,
        populationNote: POP_NOTE,
        color: VILLAGE_COLORS[i % VILLAGE_COLORS.length],
        coordinates: g.coords,
        isMulti: g.isMulti,
        geoid: props.SWIS || String(i),
      };
    })
    .filter(Boolean);
}
function buildSchoolDistricts(boundaries) {
  return boundaries.schoolDistricts
    .map((f, i) => {
      const g = geomToLeaflet(f);
      if (!g) return null;
      return {
        name: `${titleCase(f.properties.NAME)} School District`,
        ...schoolStats(f.properties.NAME),
        color: SCHOOL_COLORS[i % SCHOOL_COLORS.length],
        coordinates: g.coords,
        isMulti: g.isMulti,
        geoid: f.properties.NAME,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name));
}
function buildLegislativeDistricts(boundaries) {
  return boundaries.legislative
    .map((f) => {
      const g = geomToLeaflet(f);
      if (!g) return null;
      const num = parseInt(f.properties.DISTRICT, 10) || 0;
      const enrollment = getEnrollment("legislative", num);
      return {
        name: `District ${num}`,
        ...getDistrictPopulation("legislative", num),
        ...residentDensity(
          boundaries,
          "legislative",
          num,
          getDistrictPopulation("legislative", num).population,
        ),
        ...enrollmentFields(enrollment),
        color: DISTRICT_COLORS[(num - 1) % DISTRICT_COLORS.length],
        coordinates: g.coords,
        isMulti: g.isMulti,
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      return (
        parseInt(a.name.replace("District ", ""), 10) -
        parseInt(b.name.replace("District ", ""), 10)
      );
    });
}
function buildElectionDistricts(boundaries) {
  return boundaries.electionDistricts
    .map((f, i) => {
      const g = geomToLeaflet(f);
      if (!g) return null;
      const name = f.properties.FULLNAME || `ED ${f.properties.ED}`;
      const enrollment = getEnrollment("electionDistricts", name);
      return {
        name,
        municipality: f.properties.MUNI || "",
        edNum: f.properties.ED || i,
        ...enrollmentFields(enrollment),
        color: DISTRICT_COLORS[i % DISTRICT_COLORS.length],
        coordinates: g.coords,
        isMulti: g.isMulti,
      };
    })
    .filter(Boolean);
}
function buildAssemblyDistricts(boundaries) {
  return boundaries.assembly
    .map((f, i) => {
      const g = geomToLeaflet(f);
      if (!g) return null;
      const enrollment = getEnrollment("assembly", f.properties.DISTRICT);
      return {
        name: `Assembly District ${f.properties.DISTRICT}`,
        ...getDistrictPopulation("assembly", f.properties.DISTRICT),
        ...residentDensity(
          boundaries,
          "assembly",
          f.properties.DISTRICT,
          getDistrictPopulation("assembly", f.properties.DISTRICT).population,
        ),
        ...enrollmentFields(enrollment),
        color: ["#f59e0b", "#10b981", "#ec4899", "#f97316"][i % 4],
        coordinates: g.coords,
        isMulti: g.isMulti,
      };
    })
    .filter(Boolean);
}
function buildSenatDistricts(boundaries) {
  return boundaries.senate
    .map((f, i) => {
      const g = geomToLeaflet(f);
      if (!g) return null;
      const enrollment = getEnrollment("senate", f.properties.DISTRICT);
      return {
        name: `Senate District ${Number(f.properties.DISTRICT)}`,
        ...getDistrictPopulation("stateSenate", f.properties.DISTRICT),
        ...residentDensity(
          boundaries,
          "stateSenate",
          f.properties.DISTRICT,
          getDistrictPopulation("stateSenate", f.properties.DISTRICT).population,
        ),
        ...enrollmentFields(enrollment),
        color: ["#8b5cf6", "#06b6d4"][i % 2],
        coordinates: g.coords,
        isMulti: g.isMulti,
      };
    })
    .filter(Boolean);
}
function buildCongressionalDistricts(boundaries) {
  return boundaries.congressional
    .map((f) => {
      const g = geomToLeaflet(f);
      if (!g) return null;
      return {
        name: `NY-${Number(f.properties.DISTRICT)} Congressional District`,
        ...getDistrictPopulation("congressional", f.properties.DISTRICT),
        ...residentDensity(
          boundaries,
          "congressional",
          f.properties.DISTRICT,
          getDistrictPopulation("congressional", f.properties.DISTRICT).population,
        ),
        ...enrollmentFields(getEnrollment("congressional", f.properties.DISTRICT)),
        color: "#0ea5e9",
        coordinates: g.coords,
        isMulti: g.isMulti,
      };
    })
    .filter(Boolean);
}
function buildCouncilDistricts(boundaries) {
  return boundaries.council.map((feature) => {
    const { DISTRICT, elections } = feature.properties;
    const geometry = geomToLeaflet(feature);
    const rows = elections.map((id) => getEnrollment("electionDistricts", "City " + id));
    const totals = rows.every(Boolean)
      ? Object.fromEntries(
          Object.keys(rows[0]).map((key) => [key, rows.reduce((sum, row) => sum + row[key], 0)]),
        )
      : null;
    return {
      name: "Council District " + DISTRICT,
      elections,
      ...enrollmentFields(totals),
      color: DISTRICT_COLORS[DISTRICT - 1],
      coordinates: geometry.coords,
      isMulti: geometry.isMulti,
    };
  });
}
var builders = {
  council: buildCouncilDistricts,
  municipalities: buildMunicipalities,
  villages: buildVillages,
  schoolDistricts: buildSchoolDistricts,
  legislative: buildLegislativeDistricts,
  electionDistricts: buildElectionDistricts,
  assembly: buildAssemblyDistricts,
  stateSenate: buildSenatDistricts,
  congressional: buildCongressionalDistricts,
};
function useLayerData(boundaries, activeLayers, scheme) {
  const cache = (0, import_react.useMemo)(() => new Map(), [boundaries]);
  return (0, import_react.useMemo)(() => {
    const layers = {};
    for (const [key, build] of Object.entries(builders)) {
      if (!boundaries || !activeLayers.includes(key)) {
        layers[key] = [];
        continue;
      }
      if (!cache.has(key)) cache.set(key, { raw: build(boundaries) });
      const entry = cache.get(key);
      if (entry.scheme !== scheme) {
        entry.items = applyColorScheme(entry.raw, scheme);
        entry.scheme = scheme;
      }
      layers[key] = entry.items;
    }
    return layers;
  }, [boundaries, activeLayers, scheme, cache]);
}

// ── council ──
// src/components/map/council.json

var council_default = /*#__PURE__*/ JSON.parse(
  '[{"type":"Feature","geometry":{"type":"Polygon","coordinates":[[[-75.92563,42.10422],[-75.92637,42.10432],[-75.92642,42.10419],[-75.92649,42.10403],[-75.92655,42.10382],[-75.92654,42.10377],[-75.92679,42.10294],[-75.92727,42.10159],[-75.92849,42.10227],[-75.92955,42.10287],[-75.93013,42.1032],[-75.93159,42.104],[-75.93185,42.10414],[-75.93199,42.10423],[-75.93296,42.10476],[-75.93407,42.10537],[-75.93515,42.10595],[-75.93617,42.10652],[-75.93685,42.10689],[-75.93722,42.10709],[-75.93929,42.10824],[-75.94153,42.10947],[-75.94245,42.10998],[-75.9434,42.11048],[-75.94363,42.11059],[-75.94433,42.11089],[-75.94506,42.11121],[-75.94541,42.11136],[-75.94543,42.11161],[-75.94543,42.11162],[-75.94545,42.11181],[-75.94547,42.11202],[-75.9455,42.11227],[-75.9455,42.11232],[-75.9455,42.11237],[-75.94552,42.11249],[-75.94553,42.11255],[-75.94556,42.11292],[-75.94556,42.11299],[-75.94561,42.1134],[-75.94563,42.11352],[-75.94566,42.11389],[-75.9457,42.11422],[-75.94572,42.11459],[-75.94577,42.11507],[-75.94582,42.11548],[-75.94583,42.11576],[-75.94539,42.1158],[-75.94512,42.11581],[-75.94488,42.11583],[-75.94449,42.11586],[-75.94411,42.11589],[-75.94375,42.11591],[-75.9436,42.11592],[-75.94297,42.11597],[-75.94276,42.11598],[-75.94253,42.116],[-75.94228,42.11602],[-75.94152,42.11607],[-75.94137,42.11608],[-75.94118,42.11609],[-75.94101,42.1161],[-75.94082,42.11611],[-75.94048,42.11614],[-75.94028,42.11615],[-75.94007,42.11616],[-75.93986,42.11617],[-75.93971,42.11618],[-75.93967,42.11617],[-75.93865,42.11617],[-75.93864,42.11617],[-75.93812,42.11617],[-75.93749,42.11622],[-75.93712,42.11623],[-75.93629,42.11628],[-75.9354,42.11632],[-75.93525,42.11633],[-75.93277,42.11646],[-75.93246,42.11647],[-75.9322,42.11649],[-75.93165,42.11651],[-75.93139,42.11653],[-75.93115,42.11654],[-75.93008,42.11659],[-75.92964,42.11662],[-75.92942,42.11663],[-75.92906,42.11665],[-75.92826,42.11669],[-75.92786,42.11671],[-75.92745,42.11673],[-75.92721,42.11674],[-75.92686,42.11676],[-75.92548,42.11683],[-75.92301,42.11687],[-75.92283,42.11687],[-75.92261,42.11687],[-75.9223,42.11688],[-75.92186,42.11688],[-75.92156,42.11689],[-75.92113,42.11691],[-75.92108,42.11786],[-75.92106,42.11826],[-75.92106,42.11834],[-75.92328,42.11822],[-75.92331,42.11849],[-75.92347,42.11848],[-75.92457,42.11843],[-75.9248,42.11842],[-75.92485,42.11885],[-75.93245,42.11857],[-75.93256,42.12066],[-75.92995,42.12075],[-75.92918,42.12078],[-75.92934,42.12274],[-75.92953,42.12547],[-75.92985,42.13011],[-75.92984,42.1313],[-75.92919,42.13133],[-75.92892,42.13134],[-75.92855,42.13136],[-75.92827,42.13137],[-75.928,42.13139],[-75.92772,42.1314],[-75.92745,42.13141],[-75.92689,42.13144],[-75.92662,42.13145],[-75.92607,42.13148],[-75.92544,42.13151],[-75.92544,42.13149],[-75.92518,42.12851],[-75.92237,42.12866],[-75.92237,42.12864],[-75.92225,42.1272],[-75.92178,42.12728],[-75.92088,42.12754],[-75.92067,42.12715],[-75.91983,42.12735],[-75.91978,42.12775],[-75.91959,42.12771],[-75.91874,42.12721],[-75.91686,42.12566],[-75.91574,42.12464],[-75.91678,42.12411],[-75.91627,42.12355],[-75.91751,42.12349],[-75.91532,42.12138],[-75.91483,42.1214],[-75.91414,42.12079],[-75.91403,42.12057],[-75.91367,42.11982],[-75.91362,42.11842],[-75.91623,42.11828],[-75.91605,42.11777],[-75.91319,42.11792],[-75.91106,42.11802],[-75.91007,42.11808],[-75.90773,42.11827],[-75.90668,42.11835],[-75.9066,42.11835],[-75.90655,42.11836],[-75.90611,42.11839],[-75.90557,42.11842],[-75.90512,42.11845],[-75.9045,42.11859],[-75.90417,42.11863],[-75.90535,42.11779],[-75.9059,42.1175],[-75.90599,42.11753],[-75.90691,42.11586],[-75.90748,42.11485],[-75.90835,42.11328],[-75.90949,42.11049],[-75.91156,42.1076],[-75.91378,42.10492],[-75.91423,42.10409],[-75.91564,42.10411],[-75.91589,42.10411],[-75.9172,42.10411],[-75.91814,42.1041],[-75.91931,42.10409],[-75.91982,42.1041],[-75.9204,42.1041],[-75.92202,42.10412],[-75.92486,42.10415],[-75.92563,42.10422]]]},"properties":{"DISTRICT":1,"elections":[1,2,3,9]}},{"type":"Feature","geometry":{"type":"Polygon","coordinates":[[[-75.92733,42.09105],[-75.92723,42.09018],[-75.92905,42.08994],[-75.92893,42.0889],[-75.93003,42.08883],[-75.93004,42.08883],[-75.92991,42.08755],[-75.93192,42.08778],[-75.93666,42.08836],[-75.94032,42.09011],[-75.94702,42.09274],[-75.94839,42.09382],[-75.94839,42.09383],[-75.9484,42.09384],[-75.94851,42.09478],[-75.94855,42.09511],[-75.94864,42.09594],[-75.94868,42.0963],[-75.94877,42.09703],[-75.94881,42.09738],[-75.94881,42.09739],[-75.94884,42.0977],[-75.94885,42.09779],[-75.94887,42.09792],[-75.94888,42.09801],[-75.94891,42.0982],[-75.94891,42.09823],[-75.94891,42.09825],[-75.94892,42.09832],[-75.94893,42.09838],[-75.94895,42.0985],[-75.94897,42.09863],[-75.94897,42.09864],[-75.94898,42.09868],[-75.94898,42.09873],[-75.94898,42.09874],[-75.94899,42.09875],[-75.94899,42.0988],[-75.94899,42.09882],[-75.949,42.09885],[-75.949,42.09887],[-75.94901,42.09892],[-75.94901,42.09896],[-75.94904,42.09917],[-75.94905,42.0992],[-75.94905,42.09923],[-75.94908,42.09939],[-75.94907,42.09946],[-75.94906,42.09954],[-75.94905,42.0996],[-75.949,42.09995],[-75.94898,42.10013],[-75.94896,42.10027],[-75.94895,42.10041],[-75.94901,42.10082],[-75.94903,42.10095],[-75.94905,42.10109],[-75.94907,42.10123],[-75.94927,42.10252],[-75.94929,42.10267],[-75.94931,42.10282],[-75.94934,42.10297],[-75.94936,42.10312],[-75.94938,42.10327],[-75.94941,42.10343],[-75.94945,42.10368],[-75.94951,42.10376],[-75.94957,42.10385],[-75.94958,42.104],[-75.9496,42.10414],[-75.94961,42.10427],[-75.94963,42.10441],[-75.94964,42.10454],[-75.94966,42.10468],[-75.94967,42.10481],[-75.94969,42.10495],[-75.9497,42.10508],[-75.94972,42.10522],[-75.94973,42.10535],[-75.94975,42.10549],[-75.94976,42.10564],[-75.94977,42.10572],[-75.94982,42.1063],[-75.94986,42.10663],[-75.94989,42.1069],[-75.94992,42.10706],[-75.94992,42.10712],[-75.94994,42.10726],[-75.94995,42.1074],[-75.94997,42.10754],[-75.94998,42.10767],[-75.95,42.10781],[-75.95001,42.10795],[-75.95003,42.10808],[-75.95004,42.10822],[-75.95006,42.10834],[-75.95007,42.10847],[-75.95011,42.10879],[-75.95012,42.10885],[-75.95012,42.10892],[-75.9502,42.1096],[-75.95024,42.10996],[-75.95026,42.11007],[-75.95029,42.11036],[-75.95034,42.11076],[-75.95034,42.11085],[-75.95023,42.11085],[-75.94908,42.11093],[-75.94776,42.11102],[-75.9477,42.11102],[-75.94715,42.11106],[-75.94682,42.11108],[-75.94664,42.11109],[-75.94635,42.1111],[-75.94627,42.1111],[-75.94604,42.11111],[-75.94581,42.11111],[-75.94539,42.11113],[-75.94541,42.11136],[-75.94506,42.11121],[-75.94433,42.11089],[-75.94363,42.11059],[-75.9434,42.11048],[-75.94245,42.10998],[-75.94153,42.10947],[-75.93929,42.10824],[-75.94055,42.10697],[-75.93954,42.10642],[-75.93848,42.10582],[-75.93743,42.10525],[-75.93639,42.10468],[-75.93693,42.10414],[-75.93759,42.10348],[-75.93654,42.10289],[-75.9355,42.10232],[-75.9355,42.10231],[-75.93487,42.10197],[-75.93446,42.10174],[-75.93415,42.10157],[-75.93342,42.10119],[-75.93263,42.10074],[-75.93127,42.09998],[-75.93124,42.09978],[-75.93116,42.09903],[-75.93102,42.09787],[-75.93096,42.09713],[-75.92926,42.09722],[-75.92919,42.09645],[-75.92912,42.09561],[-75.92903,42.09477],[-75.92895,42.09396],[-75.92888,42.0931],[-75.9288,42.0922],[-75.92747,42.09225],[-75.92733,42.09105]]]},"properties":{"DISTRICT":2,"elections":[4,5,7,17,18]}},{"type":"Feature","geometry":{"type":"Polygon","coordinates":[[[-75.92059,42.09686],[-75.92108,42.09538],[-75.92008,42.09519],[-75.91881,42.09496],[-75.91875,42.09512],[-75.91779,42.09494],[-75.91727,42.09484],[-75.91658,42.09471],[-75.91653,42.09469],[-75.91659,42.09431],[-75.91708,42.0932],[-75.91709,42.0932],[-75.91732,42.09269],[-75.91729,42.0925],[-75.91728,42.09241],[-75.91726,42.09206],[-75.91797,42.09138],[-75.92539,42.08762],[-75.92871,42.08741],[-75.92991,42.08755],[-75.93004,42.08883],[-75.93003,42.08883],[-75.92893,42.0889],[-75.92905,42.08994],[-75.92723,42.09018],[-75.92733,42.09105],[-75.92747,42.09225],[-75.9288,42.0922],[-75.92888,42.0931],[-75.92895,42.09396],[-75.92903,42.09477],[-75.92912,42.09561],[-75.92919,42.09645],[-75.92926,42.09722],[-75.93096,42.09713],[-75.93102,42.09787],[-75.93116,42.09903],[-75.93124,42.09978],[-75.93127,42.09998],[-75.93263,42.10074],[-75.93342,42.10119],[-75.93415,42.10157],[-75.93446,42.10174],[-75.93487,42.10197],[-75.9355,42.10231],[-75.9355,42.10232],[-75.93654,42.10289],[-75.93759,42.10348],[-75.93693,42.10414],[-75.93639,42.10468],[-75.93743,42.10525],[-75.93848,42.10582],[-75.93954,42.10642],[-75.94055,42.10697],[-75.93929,42.10824],[-75.93722,42.10709],[-75.93685,42.10689],[-75.93617,42.10652],[-75.93515,42.10595],[-75.93407,42.10537],[-75.93296,42.10476],[-75.93199,42.10423],[-75.93185,42.10414],[-75.93159,42.104],[-75.93013,42.1032],[-75.92955,42.10287],[-75.92849,42.10227],[-75.92727,42.10159],[-75.92679,42.10294],[-75.92654,42.10377],[-75.92655,42.10382],[-75.92649,42.10403],[-75.92642,42.10419],[-75.92637,42.10432],[-75.92563,42.10422],[-75.92486,42.10415],[-75.92202,42.10412],[-75.9204,42.1041],[-75.91982,42.1041],[-75.91931,42.10409],[-75.91814,42.1041],[-75.91816,42.10405],[-75.91824,42.10381],[-75.91852,42.10299],[-75.91914,42.10111],[-75.91979,42.09922],[-75.92022,42.09795],[-75.92041,42.09739],[-75.92043,42.09731],[-75.92054,42.097],[-75.92059,42.09686]]]},"properties":{"DISTRICT":3,"elections":[6,8,12,20]}},{"type":"Feature","geometry":{"type":"Polygon","coordinates":[[[-75.90837,42.09479],[-75.90833,42.09471],[-75.90823,42.09451],[-75.90805,42.09412],[-75.908,42.09402],[-75.90778,42.09362],[-75.90773,42.09351],[-75.90814,42.09346],[-75.91177,42.09287],[-75.91393,42.09262],[-75.91471,42.09249],[-75.91582,42.09231],[-75.91634,42.09222],[-75.91648,42.09219],[-75.91694,42.09212],[-75.91726,42.09206],[-75.91728,42.09241],[-75.91729,42.0925],[-75.91732,42.09269],[-75.91709,42.0932],[-75.91659,42.09431],[-75.9165354054054,42.09469216216216],[-75.91658,42.09471],[-75.91727,42.09484],[-75.91779,42.09494],[-75.91875,42.09512],[-75.91881,42.09496],[-75.92008,42.09519],[-75.92108,42.09538],[-75.92059,42.09686],[-75.92043,42.09731],[-75.92041,42.09739],[-75.92022,42.09795],[-75.91979,42.09922],[-75.91914,42.10111],[-75.91852,42.10299],[-75.91824,42.10381],[-75.91816,42.10405],[-75.91814,42.1041],[-75.9172,42.10411],[-75.91589,42.10411],[-75.91564,42.10411],[-75.91423,42.10409],[-75.91378,42.10492],[-75.91156,42.1076],[-75.90949,42.11049],[-75.90835,42.11328],[-75.90748,42.11485],[-75.90691,42.11586],[-75.90599,42.11753],[-75.9059,42.1175],[-75.90535,42.11779],[-75.90417,42.11863],[-75.90392,42.11866],[-75.90358,42.11894],[-75.90322,42.11922],[-75.90313,42.11919],[-75.90219,42.11885],[-75.90165,42.11865],[-75.90145,42.11863],[-75.90094,42.11865],[-75.89905,42.11876],[-75.89788,42.11884],[-75.89651,42.11892],[-75.89634,42.11893],[-75.89588,42.11897],[-75.89568,42.11898],[-75.89523,42.11901],[-75.89507,42.11901],[-75.89458,42.11902],[-75.89427,42.11902],[-75.8939,42.11905],[-75.89392,42.11876],[-75.89394,42.11845],[-75.894,42.11718],[-75.89404,42.11581],[-75.89405,42.11538],[-75.89406,42.11527],[-75.89408,42.11498],[-75.89417,42.11386],[-75.89423,42.11266],[-75.89424,42.11132],[-75.89424,42.1113],[-75.89425,42.11116],[-75.89429,42.11041],[-75.89436,42.10951],[-75.89515,42.10774],[-75.89533,42.1074],[-75.89551,42.10717],[-75.89552,42.10715],[-75.89497,42.10718],[-75.89526,42.10663],[-75.89539,42.10634],[-75.89545,42.10595],[-75.89539,42.10554],[-75.89527,42.10524],[-75.89504,42.10489],[-75.8945,42.10439],[-75.89415,42.10419],[-75.8939,42.10408],[-75.89351,42.10394],[-75.89368,42.10377],[-75.89454,42.10375],[-75.89652,42.10376],[-75.89742,42.10378],[-75.89806,42.10379],[-75.89832,42.1038],[-75.89872,42.10379],[-75.89939,42.1038],[-75.89978,42.1038],[-75.89988,42.1038],[-75.89989,42.10351],[-75.89989,42.10339],[-75.90016,42.10335],[-75.90089,42.10323],[-75.90129,42.10316],[-75.90159,42.10312],[-75.90245,42.10289],[-75.9056,42.10199],[-75.90867,42.10124],[-75.90866,42.10121],[-75.90825,42.10041],[-75.90787,42.09965],[-75.90889,42.09936],[-75.90949,42.0992],[-75.91054,42.0989],[-75.9103,42.09842],[-75.91015,42.09816],[-75.90973,42.09746],[-75.90967,42.09737],[-75.90927,42.09658],[-75.90888,42.0958],[-75.90837,42.09479]]]},"properties":{"DISTRICT":4,"elections":[10,13,19,21]}},{"type":"Feature","geometry":{"type":"Polygon","coordinates":[[[-75.9015,42.07782],[-75.90146,42.07748],[-75.90141,42.07714],[-75.90139,42.07696],[-75.90129,42.07618],[-75.90124,42.0758],[-75.90119,42.07542],[-75.9011,42.07465],[-75.90107,42.07446],[-75.90102,42.07408],[-75.90097,42.07371],[-75.90102,42.07371],[-75.9012,42.07369],[-75.90136,42.07368],[-75.90399,42.07352],[-75.90455,42.07348],[-75.9062,42.07338],[-75.91344,42.07293],[-75.9135,42.07292],[-75.9136,42.07292],[-75.91367,42.07291],[-75.91399,42.07289],[-75.91536,42.07281],[-75.91553,42.0728],[-75.9162,42.07276],[-75.91642,42.07274],[-75.91719,42.07269],[-75.91755,42.07267],[-75.91793,42.07265],[-75.91811,42.07264],[-75.91816,42.07263],[-75.91865,42.0726],[-75.92019,42.07251],[-75.92024,42.0725],[-75.92052,42.07248],[-75.92057,42.07248],[-75.9206,42.07248],[-75.92078,42.07247],[-75.92083,42.07246],[-75.92223,42.07237],[-75.92707,42.07207],[-75.92763,42.07204],[-75.92802,42.07201],[-75.92837,42.07199],[-75.92839,42.07225],[-75.92842,42.07258],[-75.92846,42.0729],[-75.9285,42.07335],[-75.92851,42.07348],[-75.92852,42.07355],[-75.92855,42.07385],[-75.92857,42.07409],[-75.9286,42.07436],[-75.92861,42.07444],[-75.92863,42.07463],[-75.92866,42.07498],[-75.92869,42.07528],[-75.92871,42.07547],[-75.92873,42.07563],[-75.92875,42.07595],[-75.92879,42.07642],[-75.9288,42.07655],[-75.92888,42.07724],[-75.9291,42.07921],[-75.92917,42.07982],[-75.92919,42.07994],[-75.92919,42.08001],[-75.92929,42.08087],[-75.9293,42.08092],[-75.92935,42.0814],[-75.92936,42.08148],[-75.92935,42.08148],[-75.92761,42.08182],[-75.92733,42.08187],[-75.92709,42.08191],[-75.92671,42.08195],[-75.92519,42.08203],[-75.92466,42.08207],[-75.92453,42.08208],[-75.92444,42.08211],[-75.92432,42.08216],[-75.92411,42.08229],[-75.92399,42.08237],[-75.92368,42.0824],[-75.92244,42.08249],[-75.9223,42.08249],[-75.92214,42.08248],[-75.92194,42.08246],[-75.92173,42.08241],[-75.92146,42.08235],[-75.92125,42.08232],[-75.92109,42.0823],[-75.92088,42.0823],[-75.92037,42.08233],[-75.92017,42.08234],[-75.92001,42.08235],[-75.91984,42.08233],[-75.91967,42.08232],[-75.91948,42.08227],[-75.9193,42.08223],[-75.91914,42.08218],[-75.91899,42.08211],[-75.91879,42.08203],[-75.91857,42.08197],[-75.91837,42.08195],[-75.9169,42.08187],[-75.91684,42.08253],[-75.91678,42.08319],[-75.91659,42.0854],[-75.91638,42.08817],[-75.91538,42.08858],[-75.91422,42.0891],[-75.9135,42.08942],[-75.91202,42.08969],[-75.9111,42.08985],[-75.91083,42.08989],[-75.90955,42.09012],[-75.90835,42.09035],[-75.90809,42.09039],[-75.90739,42.09052],[-75.90649,42.09069],[-75.9064,42.08996],[-75.90633,42.08938],[-75.90624,42.08867],[-75.90317,42.08887],[-75.90325,42.08957],[-75.90271,42.08962],[-75.90261,42.0896],[-75.90209,42.08974],[-75.90134,42.08996],[-75.90011,42.09041],[-75.89771,42.09138],[-75.89754,42.09145],[-75.89746,42.09149],[-75.89742,42.09152],[-75.89739,42.09156],[-75.89738,42.09161],[-75.89738,42.09167],[-75.89742,42.09198],[-75.89748,42.09243],[-75.89753,42.09276],[-75.89325,42.09365],[-75.89352,42.09438],[-75.8938,42.09515],[-75.8927,42.09538],[-75.89163,42.09558],[-75.8912,42.09566],[-75.89012,42.09583],[-75.8899,42.09588],[-75.88979,42.09591],[-75.88969,42.09595],[-75.88945,42.09606],[-75.88825,42.09664],[-75.88738,42.09709],[-75.88652,42.0975],[-75.88551,42.09797],[-75.88516,42.09811],[-75.88487,42.09822],[-75.88452,42.09835],[-75.88427,42.09844],[-75.88371,42.09862],[-75.8813,42.09936],[-75.88094,42.09947],[-75.87908,42.10005],[-75.87872,42.10013],[-75.87669,42.1007],[-75.87612,42.10085],[-75.87601,42.10088],[-75.87582,42.1009],[-75.87563,42.10091],[-75.87549,42.1009],[-75.87533,42.10089],[-75.87489,42.10081],[-75.87471,42.10079],[-75.87415,42.1007],[-75.87377,42.10064],[-75.87341,42.10058],[-75.87308,42.10053],[-75.87307,42.10044],[-75.87305,42.10039],[-75.87302,42.10034],[-75.87298,42.10032],[-75.87294,42.10029],[-75.87289,42.10028],[-75.87282,42.10027],[-75.87272,42.10026],[-75.87225,42.10027],[-75.87205,42.10027],[-75.87187,42.10028],[-75.87149,42.10029],[-75.87085,42.10025],[-75.87048,42.10022],[-75.87027,42.10016],[-75.86994,42.10002],[-75.86955,42.09985],[-75.8692,42.09969],[-75.86917,42.09967],[-75.86925,42.09962],[-75.86977,42.09932],[-75.86997,42.0992],[-75.87006,42.09915],[-75.87029,42.09902],[-75.87039,42.09896],[-75.87051,42.09889],[-75.87072,42.09877],[-75.8708,42.09873],[-75.87087,42.09869],[-75.87095,42.09864],[-75.87144,42.09836],[-75.87152,42.09831],[-75.87314,42.09738],[-75.87349,42.09718],[-75.87374,42.09703],[-75.87417,42.09679],[-75.87464,42.09651],[-75.87509,42.09625],[-75.87527,42.09615],[-75.87532,42.09612],[-75.8757,42.0959],[-75.87619,42.09562],[-75.87637,42.09552],[-75.87654,42.09542],[-75.87671,42.09532],[-75.87688,42.09522],[-75.87706,42.09512],[-75.87723,42.09502],[-75.8774,42.09493],[-75.8775,42.09486],[-75.87757,42.09483],[-75.87774,42.09473],[-75.87791,42.09463],[-75.87832,42.09439],[-75.87871,42.09417],[-75.87882,42.09411],[-75.87915,42.09391],[-75.87957,42.09367],[-75.87966,42.09362],[-75.87977,42.09356],[-75.88021,42.09331],[-75.88037,42.09321],[-75.88056,42.09311],[-75.8808,42.09297],[-75.88085,42.09294],[-75.88086,42.09293],[-75.88096,42.09287],[-75.88125,42.09271],[-75.8815,42.09256],[-75.88173,42.09243],[-75.88346,42.09144],[-75.88356,42.09138],[-75.88364,42.09133],[-75.88415,42.09104],[-75.88429,42.09096],[-75.88474,42.0907],[-75.88491,42.09061],[-75.88521,42.09043],[-75.88546,42.09029],[-75.88581,42.09008],[-75.88649,42.08969],[-75.88664,42.08961],[-75.88669,42.08958],[-75.887,42.0894],[-75.88716,42.0893],[-75.88739,42.08917],[-75.88753,42.08909],[-75.88804,42.0888],[-75.88854,42.08851],[-75.88874,42.0884],[-75.88925,42.08811],[-75.8895,42.08796],[-75.88976,42.08781],[-75.88993,42.08772],[-75.89065,42.0873],[-75.89148,42.08725],[-75.89559,42.08699],[-75.89581,42.08697],[-75.8976,42.08686],[-75.89777,42.08685],[-75.89803,42.08683],[-75.89827,42.08682],[-75.89855,42.0868],[-75.8993,42.08675],[-75.89944,42.08674],[-75.89987,42.08671],[-75.90244,42.08655],[-75.90238,42.08601],[-75.90236,42.08582],[-75.90232,42.08541],[-75.9023,42.0852],[-75.90223,42.08455],[-75.90223,42.0845],[-75.90222,42.08445],[-75.90221,42.08426],[-75.9022,42.08423],[-75.90219,42.08404],[-75.90216,42.08374],[-75.90214,42.08359],[-75.90213,42.08341],[-75.902,42.08205],[-75.90199,42.08189],[-75.89942,42.08202],[-75.89744,42.08212],[-75.89753,42.08303],[-75.89746,42.08299],[-75.89738,42.08297],[-75.89729,42.08296],[-75.8972,42.08298],[-75.89713,42.083],[-75.89712,42.08301],[-75.89711,42.08302],[-75.89707,42.08304],[-75.89705,42.08306],[-75.89703,42.08309],[-75.897,42.08312],[-75.89698,42.08315],[-75.89694,42.08321],[-75.89686,42.08331],[-75.89679,42.0834],[-75.89675,42.08347],[-75.89668,42.08356],[-75.89665,42.0836],[-75.89661,42.08363],[-75.89655,42.08363],[-75.8965,42.08362],[-75.89647,42.08359],[-75.89644,42.08356],[-75.89641,42.08353],[-75.89636,42.08347],[-75.89628,42.08339],[-75.89623,42.08332],[-75.89622,42.0833],[-75.89619,42.08325],[-75.89616,42.0832],[-75.89614,42.08317],[-75.89612,42.08311],[-75.8961,42.08306],[-75.89609,42.08301],[-75.89608,42.08297],[-75.89607,42.08288],[-75.89606,42.08283],[-75.89606,42.08278],[-75.89605,42.08269],[-75.89605,42.08264],[-75.89604,42.08258],[-75.89604,42.08254],[-75.89603,42.08246],[-75.89602,42.0823],[-75.89601,42.08219],[-75.89588,42.0822],[-75.89566,42.08221],[-75.89562,42.08221],[-75.89556,42.08222],[-75.89431,42.0823],[-75.89439,42.08166],[-75.89449,42.08091],[-75.89454,42.08052],[-75.89456,42.08041],[-75.89457,42.08036],[-75.89464,42.08011],[-75.89475,42.07971],[-75.89483,42.07941],[-75.89488,42.07927],[-75.89494,42.07912],[-75.89503,42.07899],[-75.89513,42.07885],[-75.89519,42.07876],[-75.89532,42.07863],[-75.89542,42.07853],[-75.89563,42.07836],[-75.89581,42.07822],[-75.89601,42.07806],[-75.89618,42.07792],[-75.89628,42.07785],[-75.89634,42.0778],[-75.89645,42.07771],[-75.89658,42.0776],[-75.89666,42.07753],[-75.89676,42.07743],[-75.8969,42.07742],[-75.89697,42.07806],[-75.89701,42.07838],[-75.89702,42.07846],[-75.89705,42.07875],[-75.89712,42.07932],[-75.89719,42.07993],[-75.89724,42.08037],[-75.90176,42.08003],[-75.90173,42.07975],[-75.90167,42.07925],[-75.90161,42.07875],[-75.9016,42.07868],[-75.9016,42.07867],[-75.9015,42.07782]]]},"properties":{"DISTRICT":5,"elections":[25,26,27,28]}},{"type":"Feature","geometry":{"type":"MultiPolygon","coordinates":[[[[-75.92935,42.08143],[-75.92935,42.0814],[-75.92936,42.08148],[-75.92935,42.08143]]],[[[-75.92952,42.083],[-75.92954,42.08323],[-75.92957,42.08351],[-75.9296,42.08377],[-75.92964,42.08413],[-75.92965,42.08422],[-75.92966,42.08429],[-75.92971,42.08479],[-75.92971,42.08484],[-75.92985,42.08483],[-75.93045,42.08479],[-75.93075,42.08477],[-75.9308,42.08477],[-75.93088,42.08476],[-75.93093,42.08476],[-75.93098,42.08476],[-75.93166,42.08472],[-75.9322,42.08468],[-75.93269,42.08465],[-75.93331,42.08461],[-75.9335,42.0846],[-75.93661,42.08441],[-75.93705,42.08438],[-75.93771,42.08434],[-75.93811,42.08431],[-75.9395,42.08422],[-75.94222,42.08406],[-75.9427,42.08403],[-75.9429,42.08402],[-75.9443,42.08393],[-75.94437,42.08392],[-75.94489,42.08389],[-75.94573,42.08384],[-75.94638,42.0838],[-75.94661,42.08379],[-75.94673,42.08378],[-75.94724,42.08375],[-75.94725,42.08378],[-75.94727,42.08393],[-75.94728,42.0841],[-75.9473,42.08425],[-75.94736,42.08479],[-75.94737,42.08485],[-75.94741,42.08516],[-75.94743,42.08538],[-75.94747,42.08571],[-75.94751,42.08604],[-75.94753,42.0862],[-75.94753,42.08625],[-75.94758,42.08669],[-75.94759,42.08676],[-75.94764,42.08719],[-75.94767,42.0875],[-75.94771,42.08785],[-75.94772,42.08788],[-75.94773,42.08799],[-75.94777,42.08837],[-75.94779,42.08853],[-75.9478,42.08859],[-75.94783,42.08886],[-75.94784,42.08892],[-75.94785,42.08905],[-75.94789,42.08935],[-75.94789,42.08942],[-75.9479,42.08951],[-75.94792,42.08962],[-75.94792,42.08966],[-75.94795,42.08992],[-75.94796,42.08998],[-75.94797,42.09009],[-75.94801,42.09044],[-75.94803,42.09058],[-75.94806,42.09091],[-75.9481,42.09122],[-75.9481,42.09124],[-75.94813,42.0915],[-75.94819,42.09206],[-75.94823,42.09233],[-75.94825,42.09251],[-75.94829,42.09288],[-75.94832,42.09339],[-75.94839,42.09382],[-75.94702,42.09274],[-75.94032,42.09011],[-75.93666,42.08836],[-75.93192,42.08778],[-75.92991,42.08755],[-75.92871,42.08741],[-75.92539,42.08762],[-75.91797,42.09138],[-75.91726,42.09206],[-75.91694,42.09212],[-75.91648,42.09219],[-75.91634,42.09222],[-75.91582,42.09231],[-75.91471,42.09249],[-75.91393,42.09262],[-75.91177,42.09287],[-75.90814,42.09346],[-75.90773,42.09351],[-75.90778,42.09362],[-75.908,42.09402],[-75.90805,42.09412],[-75.90823,42.09451],[-75.90833,42.09471],[-75.90837,42.09479],[-75.90888,42.0958],[-75.90927,42.09658],[-75.90967,42.09737],[-75.90973,42.09746],[-75.91015,42.09816],[-75.9103,42.09842],[-75.91054,42.0989],[-75.90949,42.0992],[-75.90889,42.09936],[-75.90787,42.09965],[-75.90825,42.10041],[-75.90867,42.10124],[-75.9056,42.10199],[-75.90245,42.10289],[-75.90159,42.10312],[-75.90129,42.10316],[-75.90089,42.10323],[-75.90016,42.10335],[-75.89989,42.10339],[-75.89989,42.10351],[-75.89988,42.1038],[-75.89978,42.1038],[-75.89939,42.1038],[-75.89872,42.10379],[-75.89832,42.1038],[-75.89806,42.10379],[-75.89742,42.10378],[-75.89652,42.10376],[-75.89454,42.10375],[-75.89368,42.10377],[-75.89351,42.10394],[-75.89348,42.10396],[-75.89347,42.10396],[-75.89084,42.10395],[-75.89052,42.10395],[-75.89053,42.10285],[-75.88589,42.10237],[-75.8838,42.10203],[-75.88223,42.1021],[-75.88129,42.10216],[-75.88123,42.10217],[-75.87889,42.10232],[-75.87844,42.10255],[-75.87634,42.10311],[-75.87614,42.10318],[-75.87326,42.10266],[-75.87142,42.10192],[-75.86723,42.10119],[-75.86709,42.10122],[-75.86705,42.10089],[-75.86743,42.10067],[-75.86804,42.10032],[-75.8681,42.10028],[-75.86917,42.09967],[-75.8692,42.09969],[-75.86955,42.09985],[-75.86994,42.10002],[-75.87027,42.10016],[-75.87048,42.10022],[-75.87085,42.10025],[-75.87149,42.10029],[-75.87187,42.10028],[-75.87205,42.10027],[-75.87225,42.10027],[-75.87272,42.10026],[-75.87282,42.10027],[-75.87289,42.10028],[-75.87294,42.10029],[-75.87298,42.10032],[-75.87302,42.10034],[-75.87305,42.10039],[-75.87307,42.10044],[-75.87308,42.10053],[-75.87341,42.10058],[-75.87377,42.10064],[-75.87415,42.1007],[-75.87471,42.10079],[-75.87489,42.10081],[-75.87533,42.10089],[-75.87549,42.1009],[-75.87563,42.10091],[-75.87582,42.1009],[-75.87601,42.10088],[-75.87612,42.10085],[-75.87669,42.1007],[-75.87872,42.10013],[-75.87908,42.10005],[-75.88094,42.09947],[-75.8813,42.09936],[-75.88371,42.09862],[-75.88427,42.09844],[-75.88452,42.09835],[-75.88487,42.09822],[-75.88516,42.09811],[-75.88551,42.09797],[-75.88652,42.0975],[-75.88738,42.09709],[-75.88825,42.09664],[-75.88945,42.09606],[-75.88969,42.09595],[-75.88979,42.09591],[-75.8899,42.09588],[-75.89012,42.09583],[-75.8912,42.09566],[-75.89163,42.09558],[-75.8927,42.09538],[-75.8938,42.09515],[-75.89352,42.09438],[-75.89325,42.09365],[-75.89753,42.09276],[-75.89748,42.09243],[-75.89742,42.09198],[-75.89738,42.09167],[-75.89738,42.09161],[-75.89739,42.09156],[-75.89742,42.09152],[-75.89746,42.09149],[-75.89754,42.09145],[-75.89771,42.09138],[-75.90011,42.09041],[-75.90134,42.08996],[-75.90209,42.08974],[-75.90261,42.0896],[-75.90271,42.08962],[-75.90325,42.08957],[-75.90317,42.08887],[-75.90624,42.08867],[-75.90633,42.08938],[-75.9064,42.08996],[-75.90649,42.09069],[-75.90739,42.09052],[-75.90809,42.09039],[-75.90835,42.09035],[-75.90955,42.09012],[-75.91083,42.08989],[-75.9111,42.08985],[-75.91202,42.08969],[-75.9135,42.08942],[-75.91422,42.0891],[-75.91538,42.08858],[-75.91638,42.08817],[-75.91659,42.0854],[-75.91678,42.08319],[-75.91684,42.08253],[-75.9169,42.08187],[-75.91837,42.08195],[-75.91857,42.08197],[-75.91879,42.08203],[-75.91899,42.08211],[-75.91914,42.08218],[-75.9193,42.08223],[-75.91948,42.08227],[-75.91967,42.08232],[-75.91984,42.08233],[-75.92001,42.08235],[-75.92017,42.08234],[-75.92037,42.08233],[-75.92088,42.0823],[-75.92109,42.0823],[-75.92125,42.08232],[-75.92146,42.08235],[-75.92173,42.08241],[-75.92194,42.08246],[-75.92214,42.08248],[-75.9223,42.08249],[-75.92244,42.08249],[-75.92368,42.0824],[-75.92399,42.08237],[-75.92411,42.08229],[-75.92432,42.08216],[-75.92444,42.08211],[-75.92453,42.08208],[-75.92466,42.08207],[-75.92519,42.08203],[-75.92671,42.08195],[-75.92709,42.08191],[-75.92733,42.08187],[-75.92761,42.08182],[-75.92935,42.08148],[-75.92936,42.08148],[-75.92937,42.08155],[-75.92942,42.08208],[-75.92946,42.08245],[-75.92947,42.08257],[-75.92952,42.083]],[[-75.90128,42.09658],[-75.9001,42.09825],[-75.90091,42.09711],[-75.90128,42.09658]]]]},"properties":{"DISTRICT":6,"elections":[14,22,23,24,29]}},{"type":"Feature","geometry":{"type":"Polygon","coordinates":[[[-75.85721,42.10554],[-75.85712,42.10475],[-75.85711,42.10472],[-75.85708,42.10446],[-75.85705,42.10423],[-75.85703,42.10403],[-75.85694,42.10312],[-75.8588,42.10294],[-75.86219,42.10265],[-75.86224,42.10263],[-75.86712,42.10149],[-75.86709,42.10122],[-75.86723,42.10119],[-75.87142,42.10192],[-75.87326,42.10266],[-75.87614,42.10318],[-75.87634,42.10311],[-75.87844,42.10255],[-75.87889,42.10232],[-75.88123,42.10217],[-75.88223,42.1021],[-75.8838,42.10203],[-75.88514,42.10225],[-75.88589,42.10237],[-75.88833,42.10262],[-75.89053,42.10285],[-75.89052,42.10395],[-75.89084,42.10395],[-75.89347,42.10396],[-75.89348,42.10396],[-75.89351,42.10394],[-75.8939,42.10408],[-75.89415,42.10419],[-75.8945,42.10439],[-75.89504,42.10489],[-75.89527,42.10524],[-75.89539,42.10554],[-75.89545,42.10595],[-75.89539,42.10634],[-75.89526,42.10663],[-75.89497,42.10718],[-75.89552,42.10715],[-75.89533,42.1074],[-75.89515,42.10774],[-75.89436,42.10951],[-75.89429,42.11041],[-75.89424,42.1113],[-75.89424,42.11132],[-75.89423,42.11266],[-75.89417,42.11386],[-75.89408,42.11498],[-75.89406,42.11527],[-75.89405,42.11538],[-75.89404,42.11581],[-75.894,42.11718],[-75.89394,42.11845],[-75.89392,42.11876],[-75.8939,42.11905],[-75.89427,42.11902],[-75.89458,42.11902],[-75.89507,42.11901],[-75.89523,42.11901],[-75.89568,42.11898],[-75.89588,42.11897],[-75.89634,42.11893],[-75.89651,42.11892],[-75.89788,42.11884],[-75.89905,42.11876],[-75.90094,42.11865],[-75.90145,42.11863],[-75.90165,42.11865],[-75.90219,42.11885],[-75.90313,42.11919],[-75.90322,42.11922],[-75.90289,42.11948],[-75.90282,42.11954],[-75.90229,42.11997],[-75.90216,42.12008],[-75.90193,42.1203],[-75.90141,42.12089],[-75.90119,42.12112],[-75.90116,42.12116],[-75.90038,42.12185],[-75.90027,42.122],[-75.90007,42.12252],[-75.89972,42.12331],[-75.89958,42.12374],[-75.8995,42.12399],[-75.89953,42.1244],[-75.89956,42.12509],[-75.89959,42.12599],[-75.89959,42.12603],[-75.89856,42.12604],[-75.89853,42.12604],[-75.89848,42.12604],[-75.89803,42.12607],[-75.89774,42.12608],[-75.89753,42.12609],[-75.89715,42.12611],[-75.89696,42.12612],[-75.89679,42.12613],[-75.8966,42.12614],[-75.89642,42.12615],[-75.89624,42.12616],[-75.89605,42.12616],[-75.89587,42.12617],[-75.8957,42.12618],[-75.89547,42.12619],[-75.89511,42.12621],[-75.89474,42.12623],[-75.89449,42.12624],[-75.89424,42.12626],[-75.89423,42.12626],[-75.8931,42.12631],[-75.89291,42.12632],[-75.89256,42.12634],[-75.89238,42.12615],[-75.889,42.12264],[-75.88818,42.12179],[-75.88768,42.12126],[-75.88735,42.12092],[-75.88718,42.12075],[-75.887,42.12056],[-75.88695,42.12051],[-75.88689,42.12044],[-75.88676,42.12031],[-75.88662,42.12017],[-75.88649,42.12003],[-75.88644,42.11998],[-75.88598,42.1195],[-75.88579,42.1193],[-75.88539,42.11888],[-75.88503,42.11851],[-75.8848,42.11827],[-75.8845,42.11796],[-75.88426,42.11771],[-75.88407,42.11752],[-75.88393,42.11736],[-75.88373,42.11713],[-75.88357,42.11699],[-75.88349,42.11691],[-75.88348,42.1169],[-75.88328,42.11669],[-75.88326,42.11667],[-75.88317,42.11658],[-75.88311,42.11651],[-75.88292,42.11632],[-75.88274,42.11613],[-75.88261,42.116],[-75.88249,42.11587],[-75.88236,42.11574],[-75.88224,42.11561],[-75.8822,42.11557],[-75.88206,42.11543],[-75.88199,42.11535],[-75.88186,42.11522],[-75.88152,42.11525],[-75.88122,42.11527],[-75.88108,42.11528],[-75.88093,42.11529],[-75.88049,42.11532],[-75.88031,42.11533],[-75.88012,42.11534],[-75.87994,42.11536],[-75.87975,42.11537],[-75.8794,42.11539],[-75.87927,42.1154],[-75.87908,42.11542],[-75.8789,42.11543],[-75.87872,42.11544],[-75.87867,42.11545],[-75.87848,42.11546],[-75.87821,42.11548],[-75.87766,42.11552],[-75.87738,42.11554],[-75.87733,42.11554],[-75.87711,42.11556],[-75.87683,42.11558],[-75.87656,42.11561],[-75.87628,42.11563],[-75.87596,42.11565],[-75.87415,42.1158],[-75.87365,42.11583],[-75.87147,42.116],[-75.87035,42.11608],[-75.86687,42.11631],[-75.86384,42.11652],[-75.86326,42.11655],[-75.86022,42.11676],[-75.85944,42.1168],[-75.85857,42.11686],[-75.85828,42.1144],[-75.85803,42.11229],[-75.85789,42.11116],[-75.8578,42.11044],[-75.85766,42.10922],[-75.85758,42.10859],[-75.85753,42.10814],[-75.85721,42.10554]],[[-75.88194,42.11442],[-75.88266,42.11466],[-75.88195,42.11442],[-75.88194,42.11442]],[[-75.87881,42.10389],[-75.87882,42.1043],[-75.87881,42.10381],[-75.87881,42.10389]]]},"properties":{"DISTRICT":7,"elections":[11,15,16,30]}}]',
);

// ── useBoundaryFeed ──
// src/pages/useBoundaryFeed.js

function useBoundaryFeed() {
  const [data, setData] = (0, import_react.useState)(null);
  const [message, setMessage] = (0, import_react.useState)("Loading boundaries…");
  const [error, setError] = (0, import_react.useState)(false);
  const current = (0, import_react.useRef)(null);
  const refresh = (0, import_react.useCallback)(async (initial = false) => {
    if (current.current) return;
    const controller = new AbortController();
    current.current = controller;
    setError(false);
    setMessage(initial === true ? "Loading boundaries…" : "Refreshing boundaries…");
    const timer = setTimeout(() => controller.abort(), 2e4);
    try {
      const response = await fetch(new URL("./boundaries.json", document.baseURI), {
        cache: "no-store",
        signal: controller.signal,
      });
      if (!response.ok) throw Error("Boundary request failed");
      const next = await response.json();
      const groups = [
        "towns",
        "villages",
        "schoolDistricts",
        "assembly",
        "senate",
        "congressional",
        "legislative",
        "electionDistricts",
      ];
      const valid = (items) =>
        Array.isArray(items) &&
        items.length > 0 &&
        items.every((f) => f.properties && Array.isArray(f.geometry?.coordinates));
      if (
        !groups.every((k) => valid(next[k])) ||
        !["assembly", "stateSenate", "congressional"].every((k) => valid(next.statewide?.[k]))
      )
        throw Error("Incomplete boundary data");
      if (current.current === controller) {
        setData({
          ...next,
          council: council_default,
        });
        setMessage(initial === true ? "" : "Boundaries refreshed");
      }
    } catch {
      if (current.current === controller) {
        setError(true);
        setMessage("Couldn’t load boundaries");
      }
    } finally {
      clearTimeout(timer);
      if (current.current === controller) current.current = null;
    }
  }, []);
  (0, import_react.useEffect)(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => refresh(true));
    });
    return () => {
      cancelAnimationFrame(frame);
      current.current?.abort();
      current.current = null;
    };
  }, [refresh]);
  (0, import_react.useEffect)(() => {
    if (message !== "Boundaries refreshed") return;
    const id = setTimeout(() => setMessage(""), 1400);
    return () => clearTimeout(id);
  }, [message]);
  return {
    data,
    message,
    error,
    refresh,
  };
}

// ── useExplorerNavigation ──
// src/pages/useExplorerNavigation.js

var tabs = ["Search", "Layers", "Legend"];
var root = {
  tab: null,
  panel: false,
};
function readView(location) {
  const q = new URLSearchParams(location.search);
  const tab = tabs.includes(q.get("tab")) ? q.get("tab") : null;
  const lat = Number(q.get("lat")),
    lng = Number(q.get("lng"));
  const result =
    q.has("lat") && q.has("lng") && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
      ? {
          lat,
          lng,
          display: q.get("address") || "Selected location",
          boundaries: location.state?.details || [],
        }
      : null;
  const layer = q.get("layer");
  const feature =
    Object.prototype.hasOwnProperty.call(LAYER_CONFIG, layer) && q.get("feature")
      ? {
          layer,
          name: q.get("feature"),
        }
      : null;
  return {
    tab,
    panel: Boolean(tab && q.has("panel")),
    result,
    feature,
  };
}
function url(view) {
  const q = new URLSearchParams();
  if (view.tab) q.set("tab", view.tab);
  if (view.panel) q.set("panel", "1");
  if (view.feature) {
    q.set("layer", view.feature.layer);
    q.set("feature", view.feature.name);
  }
  if (view.result) {
    const { lat, lng, display } = view.result;
    q.set("lat", lat);
    q.set("lng", lng);
    q.set("address", display);
  }
  return {
    pathname: "/",
    search: q.toString(),
  };
}
function useExplorerNavigation() {
  const location = useLocation();
  const navigate = useNavigate();
  const view = (0, import_react.useMemo)(() => readView(location), [location]);
  const stacks = location.state?.stacks || {};
  const current = view.tab || "Map";
  const write = (next, history, replace = false, parent = false) => {
    navigate(url(next), {
      replace,
      state: {
        stacks: history,
        details: next.result?.boundaries,
        parent,
      },
    });
  };
  const enter = (next) => {
    const tab = next.tab || "Map";
    const stack = tab === current ? [...(stacks[tab] || []), view] : [];
    write(
      next,
      {
        ...stacks,
        [current]: [...(stacks[current] || []), view],
        [tab]: stack,
      },
      false,
      tab === current || current === "Map",
    );
  };
  const switchTab = (tab) => {
    const history = {
      ...stacks,
      [current]: [...(stacks[current] || []), view],
    };
    const saved = tab === current ? [] : history[tab] || [];
    const next = saved[saved.length - 1] || {
      tab,
      panel: true,
    };
    write(
      next,
      {
        ...history,
        [tab]: saved.slice(0, -1),
      },
      tab === current,
    );
  };
  const back = () => {
    if (location.state?.parent) return navigate(-1);
    const stack = stacks[current] || [];
    const parent =
      stack[stack.length - 1] ||
      (view.feature && view.result
        ? {
            ...view,
            feature: null,
          }
        : root);
    write(
      parent,
      {
        ...stacks,
        [current]: stack.slice(0, -1),
      },
      true,
    );
  };
  const clearSelection = (layer) => {
    const matches = (entry) => entry.feature && (!layer || entry.feature.layer === layer);
    if (!matches(view) && !Object.values(stacks).some((entries) => entries.some(matches))) return;
    const history = Object.fromEntries(
      Object.entries(stacks).map(([tab, entries]) => [
        tab,
        entries.filter((entry) => !matches(entry)),
      ]),
    );
    const next = matches(view)
      ? {
          ...view,
          feature: null,
        }
      : view;
    write(next, history, true);
  };
  return {
    view,
    select: (0, import_react.useCallback)(
      (item, layer) => {
        enter({
          ...view,
          panel: false,
          feature: {
            layer,
            name: item.name,
          },
        });
      },
      [location],
    ),
    switchTab,
    clearSelection,
    back,
    open: (tab) =>
      enter({
        ...view,
        tab,
        panel: true,
      }),
    showResult: (result) =>
      enter({
        tab: "Search",
        result,
        panel: false,
      }),
    clear: () =>
      write(
        {
          ...view,
          result: null,
          feature: null,
        },
        {
          ...stacks,
          [current]: [],
        },
        true,
      ),
    dismiss: () => {
      if (view.result || view.feature) back();
      else
        write(
          root,
          {
            ...stacks,
            [current]: [...(stacks[current] || []), view],
          },
          true,
        );
    },
  };
}

// ── PullArea ──
// src/pages/PullArea.jsx

function PullArea({ children, feed, offsets, slot }) {
  const ref = (0, import_react.useRef)(null);
  const [distance, setDistance] = (0, import_react.useState)(0);
  (0, import_react.useEffect)(() => {
    const el = ref.current;
    el.scrollTop = offsets.current[slot] || 0;
    let start,
      pull = 0;
    const cancel = () => {
      start = null;
      pull = 0;
      setDistance(0);
    };
    function begin(e) {
      cancel();
      if (
        el.scrollTop <= 0 &&
        e.touches.length === 1 &&
        !e.target.closest("input,select,textarea,a") &&
        !window.getSelection()?.toString()
      )
        start = e.touches[0];
    }
    function move(e) {
      if (!start || e.touches.length !== 1 || el.scrollTop > 0) return cancel();
      const dy = e.touches[0].clientY - start.clientY;
      if (dy < 0 || Math.abs(e.touches[0].clientX - start.clientX) > dy + 5) return cancel();
      if (e.cancelable) e.preventDefault();
      pull = Math.min(84, dy * 0.52);
      setDistance(pull);
    }
    function end() {
      if (pull >= 52) feed.refresh();
      cancel();
    }
    el.addEventListener("touchstart", begin, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", cancel);
    return () => {
      el.removeEventListener("touchstart", begin);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", cancel);
    };
  }, [slot, offsets, feed.refresh]);
  return (0, import_jsx_runtime.jsxs)("div", {
    ref,
    className: "panel-scroll overscroll-contain",
    onScroll: (e) => {
      offsets.current[slot] = e.currentTarget.scrollTop;
    },
    children: [
      (0, import_jsx_runtime.jsx)("div", {
        className: "pull-indicator",
        role: "status",
        style: { height: distance || (feed.message ? 48 : 0) },
        children:
          distance > 0
            ? (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, {
                children: [
                  (0, import_jsx_runtime.jsx)(ArrowDown, { size: 18 }),
                  distance >= 52 ? "Release to refresh" : "Pull to refresh",
                ],
              })
            : feed.error
              ? (0, import_jsx_runtime.jsx)("button", {
                  onClick: feed.refresh,
                  children: "Retry loading boundaries",
                })
              : feed.message &&
                (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, {
                  children: [
                    feed.message.startsWith("Refreshing") &&
                      (0, import_jsx_runtime.jsx)(LoaderCircle, {
                        className: "animate-spin",
                        size: 18,
                      }),
                    feed.message,
                  ],
                }),
      }),
      children,
    ],
  });
}

// ── MapExplorer ──
// src/pages/MapExplorer.jsx

function MapCredits() {
  return (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, {
    children: [
      "Map data from",
      " ",
      (0, import_jsx_runtime.jsx)("a", {
        href: "https://www.openstreetmap.org/copyright",
        target: "_blank",
        rel: "noopener noreferrer",
        children: "OpenStreetMap",
      }),
      ",",
      " ",
      (0, import_jsx_runtime.jsx)("a", {
        href: "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer",
        target: "_blank",
        rel: "noopener noreferrer",
        children: "ESRI",
      }),
      ",",
      " ",
      (0, import_jsx_runtime.jsx)("a", {
        href: "https://gis.broomecountyny.gov/arcgis/rest/services/elections/br_elections/MapServer",
        target: "_blank",
        rel: "noopener noreferrer",
        children: "Broome County GIS",
      }),
      ".",
    ],
  });
}
function AboutExplorer({ boundaries, compact = false }) {
  const dialog = (0, import_react.useRef)(null);
  return (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, {
    children: [
      (0, import_jsx_runtime.jsxs)("button", {
        className: "explorer-brand",
        "aria-label": "About Broome Explorer",
        "aria-haspopup": "dialog",
        onClick: () => dialog.current.showModal(),
        children: [
          !compact && (0, import_jsx_runtime.jsx)(ExplorerLogo, {}),
          (0, import_jsx_runtime.jsxs)("span", {
            children: [
              "Broome Explorer",
              !compact &&
                (0, import_jsx_runtime.jsx)("span", {
                  className: "block text-sm font-normal text-muted-foreground",
                  children: "Interactive Boundary Map",
                }),
            ],
          }),
        ],
      }),
      (0, import_react_dom.createPortal)(
        (0, import_jsx_runtime.jsx)("dialog", {
          ref: dialog,
          className: "explorer-about",
          "aria-labelledby": "about-title",
          onClick: (event) => {
            if (event.target === event.currentTarget) dialog.current.close();
          },
          children: (0, import_jsx_runtime.jsxs)("div", {
            children: [
              (0, import_jsx_runtime.jsx)("button", {
                className: "icon-button",
                "aria-label": "Close About",
                onClick: () => dialog.current.close(),
                children: (0, import_jsx_runtime.jsx)(X, { size: 20 }),
              }),
              (0, import_jsx_runtime.jsx)(ExplorerLogo, {}),
              (0, import_jsx_runtime.jsx)("h2", {
                id: "about-title",
                children: "Broome Explorer",
              }),
              (0, import_jsx_runtime.jsx)("p", {
                children:
                  "Explore towns, villages, school districts, and election districts across Broome County, New York.",
              }),
              (0, import_jsx_runtime.jsx)("p", {
                children:
                  "Search for an address or turn on a map layer. Select an area to see population, population density, and voter registration figures where available.",
              }),
              (0, import_jsx_runtime.jsxs)("section", {
                className: "map-sources",
                "aria-label": "Map sources",
                children: [
                  (0, import_jsx_runtime.jsx)("div", {
                    children: (0, import_jsx_runtime.jsx)(MapCredits, {}),
                  }),
                  (0, import_jsx_runtime.jsxs)("div", {
                    className: "mt-2",
                    children: [
                      "Powered by Esri Light Gray Canvas",
                      (0, import_jsx_runtime.jsx)("br", {}),
                      "© Esri, HERE, Garmin, © OpenStreetMap contributors",
                    ],
                  }),
                  boundaries?.pulledAt &&
                    (0, import_jsx_runtime.jsxs)("div", {
                      className: "mt-2",
                      children: ["Boundaries last updated ", boundaryDate(boundaries)],
                    }),
                ],
              }),
              (0, import_jsx_runtime.jsx)("footer", {
                children: "© 2026 Matthew Wahila. All rights reserved.",
              }),
            ],
          }),
        }),
        document.body,
      ),
    ],
  });
}
var icons = {
  Search,
  Layers,
  Legend: List,
};
function TabBar({ nav, reset }) {
  return (0, import_jsx_runtime.jsx)("nav", {
    "aria-label": "Map tools",
    className: "map-tabs",
    children: tabs.map((tab) => {
      const Icon = icons[tab];
      const selected = nav.view.tab === tab;
      return (0, import_jsx_runtime.jsxs)(
        "button",
        {
          "aria-current": selected ? "page" : void 0,
          onClick: () => {
            if (selected) reset(tab);
            nav.switchTab(tab);
          },
          children: [
            (0, import_jsx_runtime.jsx)(Icon, {
              size: 21,
              "aria-hidden": true,
            }),
            tab,
          ],
        },
        tab,
      );
    }),
  });
}
function MapExplorer() {
  const [mobile, setMobile] = (0, import_react.useState)(
    () => matchMedia("(max-width: 767.98px)").matches,
  );
  const [sidebarOpen, setSidebarOpen] = (0, import_react.useState)(true);
  const [active, setActive] = (0, import_react.useState)([]);
  const [colorScheme, setColorScheme] = (0, import_react.useState)("random");
  const [query, setQuery] = (0, import_react.useState)("");
  const [expanded, setExpanded] = (0, import_react.useState)(true);
  const [revision, setRevision] = (0, import_react.useState)(0);
  const offsets = (0, import_react.useRef)({});
  const feed = useBoundaryFeed();
  const nav = useExplorerNavigation();
  const { view } = nav;
  const { feature, result, tab, panel } = view;
  (0, import_react.useEffect)(() => {
    const media = matchMedia("(max-width: 767.98px)");
    const update = () => setMobile(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const activeLayers = (0, import_react.useMemo)(
    () => (feature && !active.includes(feature.layer) ? [...active, feature.layer] : active),
    [active, feature?.layer],
  );
  const layers = useLayerData(feed.data, activeLayers, colorScheme);
  const item = feature && layers[feature.layer]?.find((x) => x.name === feature.name);
  const selected = item && {
    ...item,
    layerKey: feature.layer,
  };
  const toggle = (key) => {
    if (activeLayers.includes(key)) nav.clearSelection(key);
    setActive(
      activeLayers.includes(key) ? activeLayers.filter((x) => x !== key) : [...activeLayers, key],
    );
  };
  const reset = (name) => {
    offsets.current[name] = 0;
    if (name === "Search") setQuery("");
    if (name === "Legend") setExpanded(true);
    setRevision((v) => v + 1);
  };
  const search = (0, import_jsx_runtime.jsx)(AddressSearch, {
    boundaries: feed.data,
    boundaryError: feed.error,
    query,
    setQuery,
    result,
    onResult: nav.showResult,
    onClear: nav.clear,
  });
  const controls = (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, {
    children: [
      (0, import_jsx_runtime.jsxs)("div", {
        className: "panel-label",
        children: [
          (0, import_jsx_runtime.jsx)(Layers, { size: 18 }),
          "Map layers ",
          (0, import_jsx_runtime.jsxs)("span", { children: [activeLayers.length, " active"] }),
        ],
      }),
      (0, import_jsx_runtime.jsx)(LayerControls, {
        activeLayers,
        onToggleLayer: toggle,
      }),
    ],
  });
  const legend = (0, import_jsx_runtime.jsx)(MapLegend, {
    activeLayers,
    layerData: layers,
    colorScheme,
    onColorSchemeChange: setColorScheme,
    open: expanded,
    setOpen: setExpanded,
  });
  const tabsBar = (0, import_jsx_runtime.jsx)(TabBar, {
    nav,
    reset,
  });
  const back = (0, import_jsx_runtime.jsx)("button", {
    "aria-label": "Back",
    className: "icon-button",
    onClick: nav.back,
    children: (0, import_jsx_runtime.jsx)(ChevronLeft, {}),
  });
  return (0, import_jsx_runtime.jsxs)("div", {
    className: "explorer w-full flex overflow-hidden bg-background",
    children: [
      (0, import_jsx_runtime.jsx)(AnimatePresence, {
        initial: false,
        children:
          !mobile &&
          sidebarOpen &&
          (0, import_jsx_runtime.jsxs)(motion.aside, {
            initial: {
              width: 0,
              opacity: 0,
            },
            animate: {
              width: 320,
              opacity: 1,
            },
            exit: {
              width: 0,
              opacity: 0,
            },
            transition: {
              duration: 0.25,
              ease: "easeInOut",
            },
            className: "desktop-panel bg-card border-r border-border",
            children: [
              (0, import_jsx_runtime.jsx)("header", {
                className: "panel-header",
                children: (0, import_jsx_runtime.jsx)("h1", {
                  children: (0, import_jsx_runtime.jsx)(AboutExplorer, { boundaries: feed.data }),
                }),
              }),
              (0, import_jsx_runtime.jsxs)(PullArea, {
                offsets,
                slot: "desktop",
                feed,
                children: [
                  search,
                  (0, import_jsx_runtime.jsx)("div", { className: "border-t my-3" }),
                  controls,
                ],
              }),
            ],
          }),
      }),
      (0, import_jsx_runtime.jsxs)("div", {
        className: "map-stage flex-1 relative min-w-0",
        children: [
          (0, import_jsx_runtime.jsx)(BroomeCountyMap, {
            activeLayers,
            boundaries: feed.data,
            layers,
            selectedFeature: selected,
            onSelect: nav.select,
            onClose: () => nav.clearSelection(),
            searchResult: result,
          }),
          (0, import_jsx_runtime.jsx)("div", {
            className: "map-credit",
            children: (0, import_jsx_runtime.jsx)(MapCredits, {}),
          }),
          !mobile && legend,
          mobile &&
            (0, import_jsx_runtime.jsxs)("header", {
              className: "mobile-heading",
              children: [
                (feature || result || tab) && back,
                (0, import_jsx_runtime.jsx)("h1", {
                  children:
                    feature?.name ||
                    (result
                      ? "Search result"
                      : (0, import_jsx_runtime.jsx)(AboutExplorer, {
                          boundaries: feed.data,
                          compact: true,
                        })),
                }),
              ],
            }),
          (0, import_jsx_runtime.jsx)("button", {
            "aria-label": mobile ? "Open map tools" : sidebarOpen ? "Hide sidebar" : "Show sidebar",
            "aria-expanded": mobile ? panel : sidebarOpen,
            className: "map-toggle icon-button",
            onClick: () => (mobile ? nav.open(tab || "Layers") : setSidebarOpen((v) => !v)),
            children: mobile
              ? (0, import_jsx_runtime.jsx)(Menu, {})
              : sidebarOpen
                ? (0, import_jsx_runtime.jsx)(ChevronLeft, {})
                : (0, import_jsx_runtime.jsx)(ChevronRight, {}),
          }),
          mobile &&
            result &&
            !feature &&
            (0, import_jsx_runtime.jsxs)("button", {
              className: "result-chip",
              onClick: () => nav.open("Search"),
              children: [
                (0, import_jsx_runtime.jsx)(Search, { size: 18 }),
                (0, import_jsx_runtime.jsx)("span", { children: result.display }),
                (0, import_jsx_runtime.jsx)(ChevronRight, { size: 18 }),
              ],
            }),
          feed.message &&
            !panel &&
            (mobile || !sidebarOpen) &&
            (0, import_jsx_runtime.jsx)("div", {
              className: "feed-status",
              role: "status",
              children: feed.error
                ? (0, import_jsx_runtime.jsx)("button", {
                    onClick: feed.refresh,
                    children: "Retry loading boundaries",
                  })
                : feed.message,
            }),
        ],
      }),
      mobile && !panel && tabsBar,
      mobile &&
        (0, import_jsx_runtime.jsx)(Root, {
          open: panel,
          onOpenChange: (open) => {
            if (!open) nav.dismiss();
          },
          children: (0, import_jsx_runtime.jsxs)(Portal, {
            children: [
              (0, import_jsx_runtime.jsx)(Overlay, { className: "tools-shade" }),
              (0, import_jsx_runtime.jsxs)(Content, {
                className: "tools-shell",
                "aria-describedby": void 0,
                onOpenAutoFocus: (event) => {
                  event.preventDefault();
                  event.currentTarget.querySelector("button")?.focus();
                },
                onCloseAutoFocus: (event) => {
                  event.preventDefault();
                  document.querySelector(".map-toggle")?.focus();
                },
                children: [
                  (0, import_jsx_runtime.jsxs)("section", {
                    className: "tools-panel",
                    children: [
                      (0, import_jsx_runtime.jsxs)("header", {
                        className: "panel-header",
                        children: [
                          back,
                          (0, import_jsx_runtime.jsx)(Title, { children: tab }),
                          (0, import_jsx_runtime.jsx)(Close, {
                            "aria-label": "Close map tools",
                            className: "icon-button",
                            children: (0, import_jsx_runtime.jsx)(X, {}),
                          }),
                        ],
                      }),
                      (0, import_jsx_runtime.jsx)(
                        PullArea,
                        {
                          slot: tab,
                          offsets,
                          feed,
                          children:
                            tab === "Search" ? search : tab === "Legend" ? legend : controls,
                        },
                        tab + revision,
                      ),
                    ],
                  }),
                  (0, import_jsx_runtime.jsx)("button", {
                    className: "tools-dismiss",
                    "aria-label": "Return to map",
                    onClick: nav.dismiss,
                  }),
                  tabsBar,
                ],
              }),
            ],
          }),
        }),
    ],
  });
}
export { MapExplorer as default };
