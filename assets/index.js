// Application startup, theme, authentication and routing

const __vite__mapDeps = (
  i,
  m = __vite__mapDeps,
  d = m.f ||
    (m.f = [
      "./MapExplorer.js",
      "./rolldown-runtime.js",
      "./libraries.js",
      "./map-libraries.js",
      "./map-libraries.css",
    ]),
) => i.map((i) => d[i]);
import { __toESM } from "./rolldown-runtime.js";
import {
  AnimatePresence,
  BrowserRouter,
  J,
  MotionConfig,
  QueryClient,
  QueryClientProvider,
  Route,
  Routes,
  X,
  clsx,
  cva,
  motion,
  require_client,
  require_jsx_runtime,
  require_react,
  twMerge,
  useLocation,
  useNavigationType,
  useQuery,
  useReducedMotion,
} from "./libraries.js";
// \0vite/modulepreload-polyfill.js
(function polyfill() {
  const relList = document.createElement("link").relList;
  if (relList && relList.supports && relList.supports("modulepreload")) return;
  for (const link of document.querySelectorAll('link[rel="modulepreload"]')) processPreload(link);
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type !== "childList") continue;
      for (const node of mutation.addedNodes)
        if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
    }
  }).observe(document, {
    childList: true,
    subtree: true,
  });
  function getFetchOpts(link) {
    const fetchOpts = {};
    if (link.integrity) fetchOpts.integrity = link.integrity;
    if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
    if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
    else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
    else fetchOpts.credentials = "same-origin";
    return fetchOpts;
  }
  function processPreload(link) {
    if (link.ep) return;
    link.ep = true;
    const fetchOpts = getFetchOpts(link);
    fetch(link.href, fetchOpts);
  }
})();

// ── use-toast ──
// src/components/ui/use-toast.jsx

var import_client = __toESM(require_client(), 1);
var import_react = __toESM(require_react(), 1);
var TOAST_LIMIT = 20;
var TOAST_REMOVE_DELAY = 1e6;
var actionTypes = {
  ADD_TOAST: "ADD_TOAST",
  UPDATE_TOAST: "UPDATE_TOAST",
  DISMISS_TOAST: "DISMISS_TOAST",
  REMOVE_TOAST: "REMOVE_TOAST",
};
var count = 0;
function genId() {
  count = (count + 1) % Number.MAX_VALUE;
  return count.toString();
}
var toastTimeouts = new Map();
var addToRemoveQueue = (toastId) => {
  if (toastTimeouts.has(toastId)) return;
  const timeout = setTimeout(() => {
    toastTimeouts.delete(toastId);
    dispatch({
      type: actionTypes.REMOVE_TOAST,
      toastId,
    });
  }, TOAST_REMOVE_DELAY);
  toastTimeouts.set(toastId, timeout);
};
var reducer = (state, action) => {
  switch (action.type) {
    case actionTypes.ADD_TOAST:
      return {
        ...state,
        toasts: [action.toast, ...state.toasts].slice(0, TOAST_LIMIT),
      };
    case actionTypes.UPDATE_TOAST:
      return {
        ...state,
        toasts: state.toasts.map((t) =>
          t.id === action.toast.id
            ? {
                ...t,
                ...action.toast,
              }
            : t,
        ),
      };
    case actionTypes.DISMISS_TOAST: {
      const { toastId } = action;
      if (toastId) addToRemoveQueue(toastId);
      else
        state.toasts.forEach((toast) => {
          addToRemoveQueue(toast.id);
        });
      return {
        ...state,
        toasts: state.toasts.map((t) =>
          t.id === toastId || toastId === void 0
            ? {
                ...t,
                open: false,
              }
            : t,
        ),
      };
    }
    case actionTypes.REMOVE_TOAST:
      if (action.toastId === void 0)
        return {
          ...state,
          toasts: [],
        };
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.toastId),
      };
  }
};
var listeners = [];
var memoryState = { toasts: [] };
function dispatch(action) {
  memoryState = reducer(memoryState, action);
  listeners.forEach((listener) => {
    listener(memoryState);
  });
}
function toast({ ...props }) {
  const id = genId();
  const update = (props) =>
    dispatch({
      type: actionTypes.UPDATE_TOAST,
      toast: {
        ...props,
        id,
      },
    });
  const dismiss = () =>
    dispatch({
      type: actionTypes.DISMISS_TOAST,
      toastId: id,
    });
  dispatch({
    type: actionTypes.ADD_TOAST,
    toast: {
      ...props,
      id,
      open: true,
      onOpenChange: (open) => {
        if (!open) dismiss();
      },
    },
  });
  return {
    id,
    dismiss,
    update,
  };
}
function useToast() {
  const [state, setState] = (0, import_react.useState)(memoryState);
  (0, import_react.useEffect)(() => {
    listeners.push(setState);
    return () => {
      const index = listeners.indexOf(setState);
      if (index > -1) listeners.splice(index, 1);
    };
  }, [state]);
  return {
    ...state,
    toast,
    dismiss: (toastId) =>
      dispatch({
        type: actionTypes.DISMISS_TOAST,
        toastId,
      }),
  };
}

// ── utils ──
// src/lib/utils.js

function cn(...inputs) {
  return twMerge(clsx(inputs));
}
(window.self, window.top);

// ── toast ──
// src/components/ui/toast.jsx

var import_jsx_runtime = require_jsx_runtime();
var ToastProvider = import_react.forwardRef(({ ...props }, ref) =>
  (0, import_jsx_runtime.jsx)("div", {
    ref,
    className:
      "toast-zone pointer-events-none fixed top-0 z-[100] flex max-h-screen w-full flex-col-reverse p-4 sm:bottom-0 sm:right-0 sm:top-auto sm:flex-col md:max-w-[420px]",
    ...props,
  }),
);
ToastProvider.displayName = "ToastProvider";
var ToastViewport = import_react.forwardRef(({ ...props }, ref) =>
  (0, import_jsx_runtime.jsx)("div", {
    ref,
    className:
      "toast-zone pointer-events-none fixed top-0 z-[100] flex max-h-screen w-full flex-col-reverse p-4 sm:bottom-0 sm:right-0 sm:top-auto sm:flex-col md:max-w-[420px]",
    ...props,
  }),
);
ToastViewport.displayName = "ToastViewport";
var toastVariants = cva(
  "group pointer-events-auto relative flex w-full items-center justify-between space-x-4 overflow-hidden rounded-md border p-6 pr-8 shadow-lg transition-all data-[swipe=cancel]:translate-x-0 data-[swipe=end]:translate-x-[var(--radix-toast-swipe-end-x)] data-[swipe=move]:translate-x-[var(--radix-toast-swipe-move-x)] data-[swipe=move]:transition-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[swipe=end]:animate-out data-[state=closed]:fade-out-80 data-[state=closed]:slide-out-to-right-full data-[state=open]:slide-in-from-top-full data-[state=open]:sm:slide-in-from-bottom-full",
  {
    variants: {
      variant: {
        default: "border bg-background text-foreground",
        destructive:
          "destructive group border-destructive bg-destructive text-destructive-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  },
);
var Toast = import_react.forwardRef(({ className, variant, ...props }, ref) => {
  return (0, import_jsx_runtime.jsx)("div", {
    ref,
    className: cn(toastVariants({ variant }), className),
    ...props,
  });
});
Toast.displayName = "Toast";
var ToastAction = import_react.forwardRef(({ className, ...props }, ref) =>
  (0, import_jsx_runtime.jsx)("div", {
    ref,
    className: cn(
      "inline-flex h-8 shrink-0 items-center justify-center rounded-md border bg-transparent px-3 text-sm font-medium ring-offset-background transition-colors hover:bg-secondary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 group-[.destructive]:border-muted/40 group-[.destructive]:hover:border-destructive/30 group-[.destructive]:hover:bg-destructive group-[.destructive]:hover:text-destructive-foreground group-[.destructive]:focus:ring-destructive",
      className,
    ),
    ...props,
  }),
);
ToastAction.displayName = "ToastAction";
var ToastClose = import_react.forwardRef(({ className, ...props }, ref) =>
  (0, import_jsx_runtime.jsx)("button", {
    ref,
    className: cn(
      "absolute right-2 top-2 rounded-md p-1 text-foreground/50 opacity-0 transition-opacity hover:text-foreground focus:opacity-100 focus:outline-none focus:ring-2 group-hover:opacity-100 group-[.destructive]:text-red-300 group-[.destructive]:hover:text-red-50 group-[.destructive]:focus:ring-red-400 group-[.destructive]:focus:ring-offset-red-600",
      className,
    ),
    "aria-label": "Dismiss notification",
    "toast-close": "",
    ...props,
    children: (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" }),
  }),
);
ToastClose.displayName = "ToastClose";
var ToastTitle = import_react.forwardRef(({ className, ...props }, ref) =>
  (0, import_jsx_runtime.jsx)("div", {
    ref,
    className: cn("text-sm font-semibold", className),
    ...props,
  }),
);
ToastTitle.displayName = "ToastTitle";
var ToastDescription = import_react.forwardRef(({ className, ...props }, ref) =>
  (0, import_jsx_runtime.jsx)("div", {
    ref,
    className: cn("text-sm opacity-90", className),
    ...props,
  }),
);
ToastDescription.displayName = "ToastDescription";

// ── toaster ──
// src/components/ui/toaster.jsx

function Toaster() {
  const { toasts } = useToast();
  return (0, import_jsx_runtime.jsxs)(ToastProvider, {
    children: [
      toasts.map(function ({ id, title, description, action, ...props }) {
        return (0, import_jsx_runtime.jsxs)(
          Toast,
          {
            ...props,
            children: [
              (0, import_jsx_runtime.jsxs)("div", {
                className: "grid gap-1",
                children: [
                  title && (0, import_jsx_runtime.jsx)(ToastTitle, { children: title }),
                  description &&
                    (0, import_jsx_runtime.jsx)(ToastDescription, { children: description }),
                ],
              }),
              action,
              (0, import_jsx_runtime.jsx)(ToastClose, {}),
            ],
          },
          id,
        );
      }),
      (0, import_jsx_runtime.jsx)(ToastViewport, {}),
    ],
  });
}

// ── query-client ──
// src/lib/query-client.js

var queryClientInstance = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// ── base44Client ──
// src/api/base44Client.js

var createEntityStub = (entityName) => ({
  list: async () => {
    console.warn(
      `[Standalone Mode] base44.entities.${entityName}.list() called. Replace with local JSON.`,
    );
    return [];
  },
  filter: async () => {
    console.warn(
      `[Standalone Mode] base44.entities.${entityName}.filter() called. Replace with local JSON.`,
    );
    return [];
  },
  get: async (id) => {
    console.warn(`[Standalone Mode] base44.entities.${entityName}.get(${id}) called.`);
    return null;
  },
  create: async (data) => data,
  update: async (id, data) => ({
    id,
    ...data,
  }),
  delete: async () => ({ success: true }),
});
var base44 = {
  auth: {
    me: async () => ({
      id: "local-user",
      role: "admin",
      email: "local@localhost",
    }),
    logout: () => {},
    redirectToLogin: () => {},
    isAuthenticated: async () => true,
  },
  entities: new Proxy({}, { get: (_, entityName) => createEntityStub(String(entityName)) }),
  functions: {
    invoke: async (fnName) => {
      console.warn(`[Standalone Mode] base44.functions.invoke("${fnName}") called.`);
      return { data: null };
    },
  },
  integrations: {
    Core: {
      InvokeLLM: async () => {
        console.warn("[Standalone Mode] InvokeLLM is disabled offline.");
        return null;
      },
      UploadFile: async () => {
        console.warn("[Standalone Mode] UploadFile is disabled offline.");
        return { file_url: "" };
      },
    },
  },
};

// ── PageNotFound ──
// src/lib/PageNotFound.jsx

function PageNotFound({}) {
  const pageName = useLocation().pathname.substring(1);
  const { data: authData, isFetched } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      try {
        return {
          user: await base44.auth.me(),
          isAuthenticated: true,
        };
      } catch (error) {
        return {
          user: null,
          isAuthenticated: false,
        };
      }
    },
  });
  return (0, import_jsx_runtime.jsx)("div", {
    className: "min-h-screen flex items-center justify-center p-6 bg-slate-50",
    children: (0, import_jsx_runtime.jsx)("div", {
      className: "max-w-md w-full",
      children: (0, import_jsx_runtime.jsxs)("div", {
        className: "text-center space-y-6",
        children: [
          (0, import_jsx_runtime.jsxs)("div", {
            className: "space-y-2",
            children: [
              (0, import_jsx_runtime.jsx)("h1", {
                className: "text-7xl font-light text-slate-300",
                children: "404",
              }),
              (0, import_jsx_runtime.jsx)("div", { className: "h-0.5 w-16 bg-slate-200 mx-auto" }),
            ],
          }),
          (0, import_jsx_runtime.jsxs)("div", {
            className: "space-y-3",
            children: [
              (0, import_jsx_runtime.jsx)("h2", {
                className: "text-2xl font-medium text-slate-800",
                children: "Page Not Found",
              }),
              (0, import_jsx_runtime.jsxs)("p", {
                className: "text-slate-600 leading-relaxed",
                children: [
                  "The page ",
                  (0, import_jsx_runtime.jsxs)("span", {
                    className: "font-medium text-slate-700",
                    children: ['"', pageName, '"'],
                  }),
                  " could not be found in this application.",
                ],
              }),
            ],
          }),
          isFetched &&
            authData.isAuthenticated &&
            authData.user?.role === "admin" &&
            (0, import_jsx_runtime.jsx)("div", {
              className: "mt-8 p-4 bg-slate-100 rounded-lg border border-slate-200",
              children: (0, import_jsx_runtime.jsxs)("div", {
                className: "flex items-start space-x-3",
                children: [
                  (0, import_jsx_runtime.jsx)("div", {
                    className:
                      "flex-shrink-0 w-5 h-5 rounded-full bg-orange-100 flex items-center justify-center mt-0.5",
                    children: (0, import_jsx_runtime.jsx)("div", {
                      className: "w-2 h-2 rounded-full bg-orange-400",
                    }),
                  }),
                  (0, import_jsx_runtime.jsxs)("div", {
                    className: "text-left space-y-1",
                    children: [
                      (0, import_jsx_runtime.jsx)("p", {
                        className: "text-sm font-medium text-slate-700",
                        children: "Admin Note",
                      }),
                      (0, import_jsx_runtime.jsx)("p", {
                        className: "text-sm text-slate-600 leading-relaxed",
                        children:
                          "This could mean that the AI hasn't implemented this page yet. Ask it to implement it in the chat.",
                      }),
                    ],
                  }),
                ],
              }),
            }),
          (0, import_jsx_runtime.jsx)("div", {
            className: "pt-6",
            children: (0, import_jsx_runtime.jsxs)("button", {
              onClick: () => (window.location.href = "/"),
              className:
                "inline-flex items-center px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-500",
              children: [
                (0, import_jsx_runtime.jsx)("svg", {
                  className: "w-4 h-4 mr-2",
                  fill: "none",
                  stroke: "currentColor",
                  viewBox: "0 0 24 24",
                  children: (0, import_jsx_runtime.jsx)("path", {
                    strokeLinecap: "round",
                    strokeLinejoin: "round",
                    strokeWidth: 2,
                    d: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
                  }),
                }),
                "Go Home",
              ],
            }),
          }),
        ],
      }),
    }),
  });
}

// ── AuthContext ──
// src/lib/AuthContext.jsx

var AuthContext = (0, import_react.createContext)();
var AuthProvider = ({ children }) => {
  const [user, setUser] = (0, import_react.useState)({
    id: "local-user",
    role: "admin",
    email: "local@localhost",
    full_name: "Local User",
  });
  const [isAuthenticated, setIsAuthenticated] = (0, import_react.useState)(true);
  const [isLoadingAuth] = (0, import_react.useState)(false);
  const [isLoadingPublicSettings] = (0, import_react.useState)(false);
  const [authError] = (0, import_react.useState)(null);
  const [appPublicSettings] = (0, import_react.useState)({
    id: "local",
    public_settings: {},
  });
  const checkAppState = async () => {};
  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
  };
  const navigateToLogin = () => {};
  return (0, import_jsx_runtime.jsx)(AuthContext.Provider, {
    value: {
      user,
      isAuthenticated,
      isLoadingAuth,
      isLoadingPublicSettings,
      authError,
      appPublicSettings,
      logout,
      navigateToLogin,
      checkAppState,
    },
    children,
  });
};
var useAuth = () => {
  const context = (0, import_react.useContext)(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};

// ── UserNotRegisteredError ──
// src/components/UserNotRegisteredError.jsx

var UserNotRegisteredError = () => {
  return (0, import_jsx_runtime.jsx)("div", {
    className:
      "flex flex-col items-center justify-center min-h-screen bg-gradient-to-b from-white to-slate-50",
    children: (0, import_jsx_runtime.jsx)("div", {
      className: "max-w-md w-full p-8 bg-white rounded-lg shadow-lg border border-slate-100",
      children: (0, import_jsx_runtime.jsxs)("div", {
        className: "text-center",
        children: [
          (0, import_jsx_runtime.jsx)("div", {
            className:
              "inline-flex items-center justify-center w-16 h-16 mb-6 rounded-full bg-orange-100",
            children: (0, import_jsx_runtime.jsx)("svg", {
              className: "w-8 h-8 text-orange-600",
              fill: "none",
              stroke: "currentColor",
              viewBox: "0 0 24 24",
              children: (0, import_jsx_runtime.jsx)("path", {
                strokeLinecap: "round",
                strokeLinejoin: "round",
                strokeWidth: "2",
                d: "M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z",
              }),
            }),
          }),
          (0, import_jsx_runtime.jsx)("h1", {
            className: "text-3xl font-bold text-slate-900 mb-4",
            children: "Access Restricted",
          }),
          (0, import_jsx_runtime.jsx)("p", {
            className: "text-slate-600 mb-8",
            children:
              "You are not registered to use this application. Please contact the app administrator to request access.",
          }),
          (0, import_jsx_runtime.jsxs)("div", {
            className: "p-4 bg-slate-50 rounded-md text-sm text-slate-600",
            children: [
              (0, import_jsx_runtime.jsx)("p", {
                children: "If you believe this is an error, you can:",
              }),
              (0, import_jsx_runtime.jsxs)("ul", {
                className: "list-disc list-inside mt-2 space-y-1",
                children: [
                  (0, import_jsx_runtime.jsx)("li", {
                    children: "Verify you are logged in with the correct account",
                  }),
                  (0, import_jsx_runtime.jsx)("li", {
                    children: "Contact the app administrator for access",
                  }),
                  (0, import_jsx_runtime.jsx)("li", {
                    children: "Try logging out and back in again",
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    }),
  });
};
// \0vite/preload-helper.js
var scriptRel = "modulepreload";
var assetsURL = function (dep, importerUrl) {
  return new URL(dep, importerUrl).href;
};
var seen = {};
var isCssPreloadUrl = function isCssPreloadUrl(url) {
  return url.pathname.endsWith(".css");
};
var preloadOnce = function preloadOnce(seen, href, preload) {
  if (href in seen) return seen[href];
  const promise = preload();
  if (!promise) {
    seen[href] = void 0;
    return;
  }
  const preloadPromise = promise.then(
    () => {
      seen[href] = void 0;
    },
    (err) => {
      seen[href] = void 0;
      throw err;
    },
  );
  seen[href] = preloadPromise;
  return preloadPromise;
};
var __vitePreload = function preload(baseModule, deps, importerUrl) {
  let promise = Promise.resolve();
  if (deps && deps.length > 0) {
    let preloadedHrefs;
    const cspNonceMeta = document.querySelector("meta[property=csp-nonce]");
    const cspNonce = cspNonceMeta?.nonce || cspNonceMeta?.getAttribute("nonce");
    function allSettled(promises) {
      return Promise.all(
        promises.map((p) =>
          Promise.resolve(p).then(
            (value) => ({
              status: "fulfilled",
              value,
            }),
            (reason) => ({
              status: "rejected",
              reason,
            }),
          ),
        ),
      );
    }
    function importMetaResolve(specifier) {
      if (import.meta.resolve) return new URL(import.meta.resolve(specifier));
      return new URL(
        specifier,
        /** #__KEEP__ */
        import.meta.url,
      );
    }
    promise = allSettled(
      deps
        .map((depString) => {
          depString = assetsURL(depString, importerUrl);
          const dep = importMetaResolve(depString);
          const isCss = isCssPreloadUrl(dep);
          return preloadOnce(seen, dep.href, () => {
            if (preloadedHrefs === void 0) {
              preloadedHrefs = {
                all: new Set(),
                styles: new Set(),
              };
              const links = document.getElementsByTagName("link");
              for (let i = links.length - 1; i >= 0; i--) {
                const link = links[i];
                preloadedHrefs.all.add(link.href);
                if (link.rel === "stylesheet") preloadedHrefs.styles.add(link.href);
              }
            }
            if ((isCss ? preloadedHrefs.styles : preloadedHrefs.all).has(dep.href)) return;
            const link = document.createElement("link");
            link.rel = isCss ? "stylesheet" : scriptRel;
            if (!isCss) link.as = "script";
            link.crossOrigin = "";
            link.href = dep.href;
            if (cspNonce) link.setAttribute("nonce", cspNonce);
            document.head.appendChild(link);
            if (isCss)
              return new Promise((res, rej) => {
                const handleSettle = (e) => {
                  link.removeEventListener("load", handleSettle);
                  link.removeEventListener("error", handleSettle);
                  if (e.type === "error") rej(new Error(`Unable to preload CSS for ${dep}`));
                  else res(e);
                };
                link.addEventListener("load", handleSettle);
                link.addEventListener("error", handleSettle);
              });
          });
        })
        .filter((p) => p !== void 0),
    );
  }
  function handlePreloadError(err) {
    const e = new Event("vite:preloadError", { cancelable: true });
    e.payload = err;
    window.dispatchEvent(e);
    if (!e.defaultPrevented) throw err;
  }
  return promise.then((res) => {
    for (const item of res || []) {
      if (item.status !== "rejected") continue;
      handlePreloadError(item.reason);
    }
    return baseModule().catch(handlePreloadError);
  });
};

// ── App ──
// src/App.jsx

var MapExplorer = import_react.lazy(() =>
  __vitePreload(
    () => import("./MapExplorer.js"),
    __vite__mapDeps([0, 1, 2, 3, 4]),
    import.meta.url,
  ),
);
function RouteFrame() {
  const location = useLocation();
  const back = useNavigationType() === "POP";
  const reduce = useReducedMotion();
  return (0, import_jsx_runtime.jsx)(AnimatePresence, {
    initial: false,
    children: (0, import_jsx_runtime.jsx)(
      motion.main,
      {
        initial: reduce ? false : { x: back ? -20 : 20 },
        animate: { x: 0 },
        transition: { duration: reduce ? 0 : 0.2 },
        children: (0, import_jsx_runtime.jsx)(import_react.Suspense, {
          fallback: (0, import_jsx_runtime.jsx)("div", {
            role: "status",
            className: "startup",
            children: "Loading map…",
          }),
          children: (0, import_jsx_runtime.jsxs)(Routes, {
            location,
            children: [
              (0, import_jsx_runtime.jsx)(Route, {
                path: "/",
                element: (0, import_jsx_runtime.jsx)(MapExplorer, {}),
              }),
              (0, import_jsx_runtime.jsx)(Route, {
                path: "*",
                element: (0, import_jsx_runtime.jsx)(PageNotFound, {}),
              }),
            ],
          }),
        }),
      },
      location.pathname,
    ),
  });
}
var AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin } = useAuth();
  if (isLoadingPublicSettings || isLoadingAuth)
    return (0, import_jsx_runtime.jsx)("div", {
      className: "fixed inset-0 flex items-center justify-center",
      children: (0, import_jsx_runtime.jsx)("div", {
        className: "w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin",
      }),
    });
  if (authError) {
    if (authError.type === "user_not_registered")
      return (0, import_jsx_runtime.jsx)(UserNotRegisteredError, {});
    else if (authError.type === "auth_required") {
      navigateToLogin();
      return null;
    }
  }
  return (0, import_jsx_runtime.jsx)(RouteFrame, {});
};
function App() {
  return (0, import_jsx_runtime.jsx)(AuthProvider, {
    children: (0, import_jsx_runtime.jsxs)(QueryClientProvider, {
      client: queryClientInstance,
      children: [
        (0, import_jsx_runtime.jsx)(BrowserRouter, {
          basename: new URL(".", document.baseURI).pathname,
          children: (0, import_jsx_runtime.jsx)(AuthenticatedApp, {}),
        }),
        (0, import_jsx_runtime.jsx)(Toaster, {}),
      ],
    }),
  });
}

// ── main ──
// src/main.jsx

import_client.createRoot(document.getElementById("root")).render(
  (0, import_jsx_runtime.jsx)(J, {
    attribute: "class",
    defaultTheme: "system",
    enableSystem: true,
    children: (0, import_jsx_runtime.jsx)(MotionConfig, {
      reducedMotion: "user",
      children: (0, import_jsx_runtime.jsx)(App, {}),
    }),
  }),
);
export { cn };
