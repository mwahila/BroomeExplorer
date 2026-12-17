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

var BASE = "https://gis.broomecountyny.gov/arcgis/rest/services/elections/br_elections/MapServer";
var SCHOOL_BASE =
  "https://gis.broomecountyny.gov/arcgis/rest/services/br_promise_zone_BUCS/MapServer";
function titleCase$1(name) {
  return String(name)
    .toLowerCase()
    .replace(/(^|[\s-])([a-z])/g, (_, gap, letter) => gap + letter.toUpperCase());
}
async function geocodeAddress(address) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(address)}`;
  const json = await (await fetch(url, { headers: { "Accept-Language": "en" } })).json();
  if (!json.length) throw new Error("Address not found. Try adding 'Broome County, NY'.");
  return {
    lat: parseFloat(json[0].lat),
    lng: parseFloat(json[0].lon),
    display: json[0].display_name,
  };
}
async function queryLayerAtPoint(layerId, lat, lng, outFields, nameField, labelFn, base = BASE) {
  const url = `${base}/${layerId}/query?geometry=${encodeURIComponent(
    JSON.stringify({
      x: lng,
      y: lat,
      spatialReference: { wkid: 4326 },
    }),
  )}&geometryType=esriGeometryPoint&spatialRel=esriSpatialRelIntersects&inSR=4326&outFields=${outFields}&returnGeometry=false&f=json`;
  const json = await (await fetch(url)).json();
  if (!json.features?.length) return null;
  const attrs = json.features[0].attributes;
  return labelFn(attrs);
}
async function townForVillage(villageSwis) {
  const base = Number(String(villageSwis).slice(0, 3)) * 100;
  const where = encodeURIComponent(`SWIS >= ${base} AND SWIS < ${base + 100} AND TYPE <> 'V'`);
  return (
    (
      await (
        await fetch(`${BASE}/7/query?where=${where}&outFields=FULLNAME&returnGeometry=false&f=json`)
      ).json()
    ).features?.[0]?.attributes?.FULLNAME || null
  );
}
async function isInsideCounty(lat, lng) {
  const url = `${BASE}/7/query?geometry=${encodeURIComponent(
    JSON.stringify({
      x: lng,
      y: lat,
      spatialReference: { wkid: 4326 },
    }),
  )}&geometryType=esriGeometryPoint&spatialRel=esriSpatialRelIntersects&inSR=4326&outFields=SWIS&returnGeometry=false&f=json`;
  const json = await (await fetch(url)).json();
  return Boolean(json.features?.length);
}
async function searchAddress(address) {
  const { lat, lng, display } = await geocodeAddress(address);
  if (!(await isInsideCounty(lat, lng)))
    throw new Error(
      "That address is outside of Broome County. Please search for an address within Broome County, NY.",
    );
  const [
    municipality,
    village,
    electionDistrict,
    legislative,
    schoolDistrict,
    assembly,
    senate,
    congressional,
  ] = await Promise.all([
    queryLayerAtPoint(7, lat, lng, "FULLNAME,TYPE", "FULLNAME", (a) =>
      a.TYPE !== "V" ? `${a.FULLNAME}` : null,
    ),
    queryLayerAtPoint(7, lat, lng, "FULLNAME,TYPE,SWIS", "FULLNAME", (a) =>
      a.TYPE === "V"
        ? {
            name: a.FULLNAME,
            swis: a.SWIS,
          }
        : null,
    ),
    queryLayerAtPoint(
      1,
      lat,
      lng,
      "FULLNAME,ED,MUNI",
      "FULLNAME",
      (a) => a.FULLNAME || `ED ${a.ED}`,
    ),
    queryLayerAtPoint(3, lat, lng, "DISTRICT", "DISTRICT", (a) => `${a.DISTRICT}`),
    queryLayerAtPoint(5, lat, lng, "NAME", "NAME", (a) => titleCase$1(a.NAME), SCHOOL_BASE),
    queryLayerAtPoint(4, lat, lng, "DISTRICT", "DISTRICT", (a) => `${a.DISTRICT}`),
    queryLayerAtPoint(5, lat, lng, "DISTRICT", "DISTRICT", (a) => `${Number(a.DISTRICT)}`),
    queryLayerAtPoint(6, lat, lng, "DISTRICT", "DISTRICT", (a) => `NY-${Number(a.DISTRICT)}`),
  ]);
  return {
    lat,
    lng,
    display,
    boundaries: [
      {
        layer: "Municipality",
        value: municipality || (village ? await townForVillage(village.swis) : null),
      },
      {
        layer: "Village",
        value: village?.name,
      },
      {
        layer: "Election District",
        value: electionDistrict,
      },
      {
        layer: "County Legislature",
        value: legislative,
      },
      {
        layer: "School District",
        value: schoolDistrict,
      },
      {
        layer: "State Assembly",
        value: assembly,
      },
      {
        layer: "State Senate",
        value: senate,
      },
      {
        layer: "Congressional District",
        value: congressional,
      },
    ].filter((b) => b.value),
  };
}

// ── AddressSearch ──
// src/components/map/AddressSearch.jsx

function AddressSearch({ onResult, onClear, result, query, setQuery }) {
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
      const res = await searchAddress(query);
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
var builders = {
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
        setData(next);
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
                  (0, import_jsx_runtime.jsxs)("div", {
                    children: [
                      "Background map ·",
                      " ",
                      (0, import_jsx_runtime.jsx)("a", {
                        href: "https://www.esri.com/",
                        target: "_blank",
                        rel: "noopener noreferrer",
                        children: "Powered by Esri",
                      }),
                    ],
                  }),
                  (0, import_jsx_runtime.jsxs)("div", {
                    children: [
                      "Esri Light Gray Canvas · HERE, Garmin, ©",
                      " ",
                      (0, import_jsx_runtime.jsx)("a", {
                        href: "https://www.openstreetmap.org/copyright",
                        target: "_blank",
                        rel: "noopener noreferrer",
                        children: "OpenStreetMap contributors",
                      }),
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
          (0, import_jsx_runtime.jsxs)("div", {
            className: "map-credit",
            children: [
              "Background map · Powered by Esri",
              (0, import_jsx_runtime.jsx)("span", {
                children: "© Esri, HERE, Garmin, © OpenStreetMap contributors",
              }),
            ],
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
