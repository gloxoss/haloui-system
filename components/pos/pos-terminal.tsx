"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowLeftRight,
  Banknote,
  Barcode,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  CreditCard,
  Delete,
  Droplets,
  FileText,
  Fuel,
  Gift,
  Image as ImageIcon,
  Layers,
  Lock,
  MessageSquare,
  Minus,
  PauseCircle,
  Percent,
  PieChart,
  Plus,
  Printer,
  RotateCcw,
  Scale,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  User,
  Utensils,
  Volume2,
  VolumeX,
  Wallet,
  Wifi,
  WifiOff,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import {
  enregistrerTicketCaisseAction,
  synchroniserTicketsHorsLigneAction,
} from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  type CaisseModeReglement,
  type CaisseSessionRecord,
  type CaisseTicketRecord,
  type OfflineTicketRecord,
  type PaiementPartiel,
} from "@/lib/types";
import { cn, formatNumber } from "@/lib/utils";
import { parseScaleBarcode } from "@/lib/scale-barcode";
import {
  enqueueOfflineTicket,
  getOfflineQueueCount,
  getQueuedOfflineTickets,
  registerPosServiceWorker,
  removeOfflineTicket,
  saveOfflineCatalog,
} from "@/lib/pos-offline";
import {
  isPosSoundEnabled,
  playPosAddSound,
  playPosRemoveSound,
  playPosSuccessSound,
  setPosSoundEnabled,
} from "@/lib/pos-sound";
import { Modal } from "@mantine/core";
import { BalanceModal } from "./balance-modal";
import { MouvementCaisseModal } from "./mouvement-caisse-modal";
import {
  PosSettlementDrawer,
  type PosTenderMethod,
} from "./pos-settlement-drawer";
import { RetourModal } from "./retour-modal";
import { SessionClotureModal } from "./session-cloture-modal";
import { SessionOuvertureModal } from "./session-ouverture-modal";

export interface PosProductItem {
  id: number;
  ref: string;
  designation: string;
  code_barre: string;
  prix_ht: number;
  prix_ttc: number;
  tva_rate: number;
  unite: string;
  categorie: string;
  stock_actuel: number;
  nature_produit?: string;
  vendu_au_poids?: number;
  code_plu?: string;
  image_url?: string;
}

interface CartLine {
  key: string;
  produitId?: number;
  ref: string;
  designation: string;
  prixUnitaireHt: number;
  prixUnitaireTtc: number;
  quantite: number;
  tvaRate: number;
  remisePourcent: number;
  note?: string;
  comped?: boolean;
}

type ServiceMode = "comptoir" | "emporter" | "livraison";

interface HeldTicket {
  id: string;
  label: string;
  serviceMode: ServiceMode;
  clientId: number | null;
  clientNom: string;
  commercialId: number | null;
  items: CartLine[];
  remisePercent: number;
  createdAt: string;
}

type PosGridCols = 4 | 5 | 6 | 8 | 10;

interface PosLayoutConfig {
  gridCols: PosGridCols;
  tileSize: "compact" | "standard" | "large";
  categoryRows: 1 | 2 | 3;
  categorySize: "md" | "lg" | "xl";
  showPhotos: boolean;
  showItemIds: boolean;
  showNumpad: boolean;
  ticketSide: "right" | "left";
  ticketWidth: number;
  categorySectionHeight: number;
  numpadHeight: number;
}

const DEFAULT_CONFIG: PosLayoutConfig = {
  gridCols: 6,
  tileSize: "standard",
  categoryRows: 1,
  categorySize: "md",
  showPhotos: false,
  showItemIds: true,
  showNumpad: true,
  ticketSide: "right",
  ticketWidth: 420,
  categorySectionHeight: 68,
  numpadHeight: 224,
};

const CONFIG_STORAGE_KEY = "haloui_pos_playground_config_v1";

function loadPosConfig(): PosLayoutConfig {
  if (typeof window === "undefined") return DEFAULT_CONFIG;
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    return { ...DEFAULT_CONFIG, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CONFIG;
  }
}

const GRID_COL_CLASSES: Record<PosGridCols, string> = {
  4: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4",
  5: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5",
  6: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6",
  8: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8",
  10: "grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-8 xl:grid-cols-10",
};

const TILE_HEIGHT_CLASSES: Record<PosLayoutConfig["tileSize"], string> = {
  compact: "min-h-[72px] p-2",
  standard: "min-h-[92px] p-2.5",
  large: "min-h-[116px] p-3",
};

const CATEGORY_SIZE_CLASSES: Record<PosLayoutConfig["categorySize"], string> = {
  md: "h-10 text-xs",
  lg: "h-12 text-[13px]",
  xl: "h-14 text-sm",
};

const QUICK_NOTE_PRESETS = [
  "Emballage cadeau",
  "Sans ticket prix",
  "À livrer",
  "Client fidèle",
  "Urgent",
  "Vérifié",
];

function getCategoryIcon(cat: string) {
  const c = (cat || "").toLowerCase();
  if (cat === "all") return Layers;
  if (c.includes("carb") || c.includes("fuel") || c.includes("gazole") || c.includes("essence"))
    return Fuel;
  if (c.includes("lubrif") || c.includes("huile") || c.includes("vidange")) return Droplets;
  if (c.includes("batt") || c.includes("élec")) return Zap;
  if (c.includes("boiss") || c.includes("alim") || c.includes("snack") || c.includes("épic"))
    return Utensils;
  if (c.includes("café") || c.includes("thé")) return Coffee;
  if (c.includes("auto") || c.includes("pièce") || c.includes("outil")) return Wrench;
  if (c.includes("serv") || c.includes("lavage")) return Sparkles;
  return Tag;
}

function getServiceLabel(mode: ServiceMode): string {
  if (mode === "comptoir") return "Comptoir";
  if (mode === "emporter") return "À emporter";
  return "Livraison";
}

function makeEmptyTicket(index: number, mode: ServiceMode = "comptoir"): HeldTicket {
  return {
    id: `ticket-${Date.now()}-${index}`,
    label: `Ticket #${index}`,
    serviceMode: mode,
    clientId: null,
    clientNom: "Client Comptoir",
    commercialId: null,
    items: [],
    remisePercent: 0,
    createdAt: new Date().toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

interface PosTerminalProps {
  initialSession: CaisseSessionRecord | null;
  branches: Array<{ id: number; name: string }>;
  products: PosProductItem[];
  clients: Array<{
    id: number;
    name: string;
    fidelite_points?: number;
    fidelite_palier?: string;
    categorie_tarifaire?: string;
  }>;
  commerciaux?: Array<{
    id: number;
    name: string;
    code?: string;
  }>;
  companyName: string;
  currentUserId: number;
  currentUserName: string;
}

export function PosTerminal({
  initialSession,
  branches,
  products,
  clients,
  commerciaux = [],
  companyName,
  currentUserId,
  currentUserName,
}: PosTerminalProps) {
  void currentUserId;

  // --- SESSION & BRANCH ---
  const [activeSession, setActiveSession] = useStateOrDefault(initialSession);
  const [selectedBranchId, setSelectedBranchId] = React.useState<number>(
    initialSession?.branch_id || branches[0]?.id || 1
  );
  const activeBranchName =
    branches.find((b) => b.id === selectedBranchId)?.name || companyName;

  // --- CLOCK & TOAST ---
  const [now, setNow] = React.useState<Date>(() => new Date());
  const [toastMsg, setToastMsg] = React.useState<{
    text: string;
    tone: "info" | "success" | "warning" | "error";
  } | null>(null);
  const toastTimerRef = React.useRef<number | null>(null);

  const toast = React.useCallback(
    (
      text: string,
      tone: "info" | "success" | "warning" | "error" = "info"
    ) => {
      setToastMsg({ text, tone });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setToastMsg(null);
      }, 2600);
    },
    []
  );

  React.useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // --- LAYOUT CONFIG (Saved in localStorage) ---
  const [config, setConfig] = React.useState<PosLayoutConfig>(DEFAULT_CONFIG);
  const [soundOn, setSoundOn] = React.useState<boolean>(true);
  const [mobileView, setMobileView] = React.useState<"menu" | "cart">("menu");

  React.useEffect(() => {
    setConfig(loadPosConfig());
    setSoundOn(isPosSoundEnabled());
  }, []);

  const updateConfig = <K extends keyof PosLayoutConfig>(
    key: K,
    value: PosLayoutConfig[K]
  ) => {
    setConfig((prev) => {
      const next = { ...prev, [key]: value };
      try {
        window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const resetConfig = () => {
    setConfig(DEFAULT_CONFIG);
    try {
      window.localStorage.setItem(
        CONFIG_STORAGE_KEY,
        JSON.stringify(DEFAULT_CONFIG)
      );
    } catch {}
    toast("Disposition réinitialisée", "info");
  };

  // --- RESIZE HANDLES ---
  const startResize = (
    kind: "ticketWidth" | "categoryHeight" | "numpadHeight",
    e: React.PointerEvent
  ) => {
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const startVal =
      kind === "ticketWidth"
        ? config.ticketWidth
        : kind === "categoryHeight"
        ? config.categorySectionHeight
        : config.numpadHeight;
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = "none";

    const onMove = (ev: PointerEvent) => {
      if (kind === "ticketWidth") {
        const dx = ev.clientX - startX;
        const raw = config.ticketSide === "left" ? startVal + dx : startVal - dx;
        updateConfig("ticketWidth", Math.round(Math.max(320, Math.min(620, raw))));
      } else if (kind === "categoryHeight") {
        const dy = ev.clientY - startY;
        updateConfig(
          "categorySectionHeight",
          Math.round(Math.max(56, Math.min(180, startVal - dy)))
        );
      } else {
        const dy = ev.clientY - startY;
        updateConfig(
          "numpadHeight",
          Math.round(Math.max(175, Math.min(340, startVal - dy)))
        );
      }
    };

    const onUp = () => {
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // --- OFFLINE / PWA ---
  const [isOnline, setIsOnline] = React.useState<boolean>(true);
  const [queuedOfflineCount, setQueuedOfflineCount] = React.useState<number>(0);
  const [isSyncingOffline, setIsSyncingOffline] = React.useState<boolean>(false);

  const handleSyncOfflineTickets = React.useCallback(async () => {
    if (isSyncingOffline || !navigator.onLine) return;
    setIsSyncingOffline(true);
    try {
      const queued = await getQueuedOfflineTickets();
      if (queued.length === 0) {
        setQueuedOfflineCount(0);
        return;
      }
      const res = await synchroniserTicketsHorsLigneAction(queued, selectedBranchId);
      if (res?.success) {
        for (const t of queued) {
          await removeOfflineTicket(t.offlineId);
        }
        setQueuedOfflineCount(0);
        toast(`${queued.length} ticket(s) hors-ligne synchronisé(s)`, "success");
      }
    } catch {
      // keep queued for next retry
    } finally {
      setIsSyncingOffline(false);
    }
  }, [isSyncingOffline, selectedBranchId, toast]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(navigator.onLine);
    const onOnline = () => {
      setIsOnline(true);
      void handleSyncOfflineTickets();
    };
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    registerPosServiceWorker();
    if (products.length > 0) saveOfflineCatalog(products);
    getOfflineQueueCount().then(setQueuedOfflineCount).catch(() => {});
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [products, handleSyncOfflineTickets]);

  // --- MULTI-TICKETS (HELD ORDERS / EN COURS) ---
  const [ticketCounter, setTicketCounter] = React.useState<number>(2);
  const [tickets, setTickets] = React.useState<HeldTicket[]>(() => [
    makeEmptyTicket(1, "comptoir"),
  ]);
  const [activeTicketId, setActiveTicketId] = React.useState<string>(
    () => tickets[0].id
  );
  const [lastPaidItems, setLastPaidItems] = React.useState<CartLine[]>([]);

  const currentTicket = React.useMemo(
    () => tickets.find((t) => t.id === activeTicketId) || tickets[0],
    [tickets, activeTicketId]
  );

  const updateCurrentTicket = React.useCallback(
    (updater: (t: HeldTicket) => HeldTicket) => {
      setTickets((prev) =>
        prev.map((t) => (t.id === currentTicket.id ? updater(t) : t))
      );
    },
    [currentTicket.id]
  );

  // --- CATALOG STATE ---
  const [selectedCategory, setSelectedCategory] = React.useState<string>("all");
  const [categoryPage, setCategoryPage] = React.useState<number>(0);
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [barcodeFlash, setBarcodeFlash] = React.useState<boolean>(false);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  // --- CART / NUMPAD / MODES ---
  const [selectedLineKey, setSelectedLineKey] = React.useState<string | null>(null);
  const [numpadBuffer, setNumpadBuffer] = React.useState<string>("");
  const [negativeMode, setNegativeMode] = React.useState<boolean>(false);

  // --- MODALS ---
  const [ouvertureOpen, setOuvertureOpen] = React.useState<boolean>(!initialSession);
  const [clotureOpen, setClotureOpen] = React.useState<boolean>(false);
  const [mouvementOpen, setMouvementOpen] = React.useState<boolean>(false);
  const [retourOpen, setRetourOpen] = React.useState<boolean>(false);
  const [balanceOpen, setBalanceOpen] = React.useState<boolean>(false);
  const [balanceProduct, setBalanceProduct] =
    React.useState<PosProductItem | null>(null);
  const [settlementOpen, setSettlementOpen] = React.useState<boolean>(false);
  const [settlementMethod, setSettlementMethod] =
    React.useState<PosTenderMethod>("especes");
  const [settlementInitialCash, setSettlementInitialCash] = React.useState<
    number | null
  >(null);
  const [submitting, setSubmitting] = React.useState<boolean>(false);
  const [runningOrdersOpen, setRunningOrdersOpen] = React.useState<boolean>(false);
  const [functionsOpen, setFunctionsOpen] = React.useState<boolean>(false);
  const [customizeOpen, setCustomizeOpen] = React.useState<boolean>(false);
  const [discountOpen, setDiscountOpen] = React.useState<boolean>(false);
  const [noteOpen, setNoteOpen] = React.useState<boolean>(false);
  const [noteDraft, setNoteDraft] = React.useState<string>("");
  const [lastCompletedTicket, setLastCompletedTicket] =
    React.useState<CaisseTicketRecord | null>(null);
  const [receiptOpen, setReceiptOpen] = React.useState<boolean>(false);

  // --- DERIVED CATALOG ---
  const categories = React.useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of products) {
      const cat = p.categorie || "Général";
      counts[cat] = (counts[cat] || 0) + 1;
    }
    return [
      { id: "all", name: "Tous", count: products.length },
      ...Object.keys(counts)
        .sort()
        .map((name) => ({ id: name, name, count: counts[name] })),
    ];
  }, [products]);

  const categoryPageSize = 5 * config.categoryRows;
  const maxCategoryPage = Math.max(
    0,
    Math.ceil(categories.length / categoryPageSize) - 1
  );
  const pagedCategories = React.useMemo(() => {
    const start = categoryPage * categoryPageSize;
    return categories.slice(start, start + categoryPageSize);
  }, [categories, categoryPage, categoryPageSize]);

  const filteredProducts = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== "all" && (p.categorie || "Général") !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        p.designation.toLowerCase().includes(q) ||
        p.ref.toLowerCase().includes(q) ||
        (p.code_barre && p.code_barre.toLowerCase().includes(q)) ||
        String(p.id) === q ||
        (p.code_plu && String(p.code_plu).includes(q))
      );
    });
  }, [products, selectedCategory, searchQuery]);

  // --- CART CALCULATIONS ---
  const cartQtyByProduct = React.useMemo(() => {
    const map: Record<number, number> = {};
    for (const l of currentTicket.items) {
      if (l.produitId) map[l.produitId] = (map[l.produitId] || 0) + l.quantite;
    }
    return map;
  }, [currentTicket.items]);

  const totals = React.useMemo(() => {
    let ht = 0;
    let ttc = 0;
    let count = 0;
    for (const l of currentTicket.items) {
      count += l.quantite;
      if (l.comped) continue;
      const factor = 1 - (l.remisePourcent || 0) / 100;
      ht += l.quantite * l.prixUnitaireHt * factor;
      ttc += l.quantite * l.prixUnitaireTtc * factor;
    }
    const remiseAmount = Number(
      ((ttc * currentTicket.remisePercent) / 100).toFixed(2)
    );
    const remiseHt = Number(
      ((ht * currentTicket.remisePercent) / 100).toFixed(2)
    );
    const netTtc = Math.max(0, Number((ttc - remiseAmount).toFixed(2)));
    const netHt = Math.max(0, Number((ht - remiseHt).toFixed(2)));
    const tva = Math.max(0, Number((netTtc - netHt).toFixed(2)));
    return {
      brutTtc: Number(ttc.toFixed(2)),
      remiseAmount,
      totalHt: netHt,
      totalTva: tva,
      totalTtc: netTtc,
      totalItems: Number(count.toFixed(3)),
    };
  }, [currentTicket]);

  const heldWithItemsCount = tickets.filter((t) => t.items.length > 0).length;

  // --- ADD / MODIFY CART ---
  const addProductToCart = React.useCallback(
    (prod: PosProductItem, qtyOverride?: number) => {
      const typedQty = numpadBuffer
        ? Math.max(0.001, parseFloat(numpadBuffer) || 1)
        : 1;
      const qty = qtyOverride ?? typedQty;
      if (qtyOverride === undefined && numpadBuffer) setNumpadBuffer("");

      const key = `${prod.id}`;
      updateCurrentTicket((t) => {
        const idx = t.items.findIndex((i) => i.key === key && !i.comped && !i.note);
        if (idx >= 0) {
          const next = [...t.items];
          next[idx] = {
            ...next[idx],
            quantite: Math.round((next[idx].quantite + qty) * 1000) / 1000,
          };
          return { ...t, items: next };
        }
        return {
          ...t,
          items: [
            ...t.items,
            {
              key: `${key}-${Date.now()}`,
              produitId: prod.id,
              ref: prod.ref,
              designation: prod.designation,
              prixUnitaireHt: prod.prix_ht,
              prixUnitaireTtc: prod.prix_ttc,
              quantite: qty,
              tvaRate: prod.tva_rate || 20,
              remisePourcent: 0,
            },
          ],
        };
      });
      setSelectedLineKey(key);
      if (soundOn) playPosAddSound();
    },
    [numpadBuffer, updateCurrentTicket, soundOn]
  );

  const handleTileClick = (prod: PosProductItem) => {
    if (negativeMode) {
      updateCurrentTicket((t) => {
        const idx = [...t.items]
          .reverse()
          .findIndex((l) => l.produitId === prod.id);
        if (idx === -1) {
          toast(`${prod.designation} absent du ticket`, "warning");
          return t;
        }
        const realIdx = t.items.length - 1 - idx;
        const target = t.items[realIdx];
        if (target.quantite <= 1) {
          return { ...t, items: t.items.filter((_, i) => i !== realIdx) };
        }
        const copy = [...t.items];
        copy[realIdx] = { ...target, quantite: target.quantite - 1 };
        return { ...t, items: copy };
      });
      if (soundOn) playPosRemoveSound();
      return;
    }

    const isWeightItem =
      prod.vendu_au_poids === 1 ||
      ["kg", "g", "kilo", "vrac"].includes((prod.unite || "").toLowerCase());
    if (isWeightItem && !numpadBuffer) {
      setBalanceProduct(prod);
      setBalanceOpen(true);
      return;
    }

    addProductToCart(prod);
  };

  // --- BARCODE / SCALE SCANNER ---
  const processScannedCode = React.useCallback(
    (rawCode: string) => {
      const code = rawCode.trim();
      if (!code) return;

      const scaleRes = parseScaleBarcode(code, products);
      if (scaleRes.isValidScaleBarcode && scaleRes.matchedProductId) {
        const prod = products.find((p) => p.id === scaleRes.matchedProductId);
        if (prod) {
          const qty = scaleRes.calculatedQuantity || 1;
          addProductToCart(prod, qty);
          setBarcodeFlash(true);
          toast(`Balance · ${prod.designation} (${qty.toFixed(3)} kg)`, "success");
          window.setTimeout(() => setBarcodeFlash(false), 1200);
          setSearchQuery("");
          return;
        }
      }

      const matched = products.find(
        (p) =>
          (p.code_barre && p.code_barre.toLowerCase() === code.toLowerCase()) ||
          p.ref.toLowerCase() === code.toLowerCase() ||
          String(p.id) === code
      );
      if (matched) {
        addProductToCart(matched, 1);
        setBarcodeFlash(true);
        toast(`Ajouté · ${matched.designation}`, "success");
        window.setTimeout(() => setBarcodeFlash(false), 800);
        setSearchQuery("");
      }
    },
    [products, addProductToCart, toast]
  );

  // Global keyboard shortcuts + scanner listener
  React.useEffect(() => {
    let buffer = "";
    let lastTime = Date.now();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F2") {
        e.preventDefault();
        handleHoldNewTicket();
        return;
      }
      if (e.key === "F4") {
        e.preventDefault();
        setBalanceProduct(null);
        setBalanceOpen(true);
        return;
      }
      if (e.key === "F8" && currentTicket.items.length > 0) {
        e.preventDefault();
        openSettlement("especes");
        return;
      }
      if (e.key === "F9" && currentTicket.items.length > 0) {
        e.preventDefault();
        openSettlement("carte");
        return;
      }
      if (
        settlementOpen ||
        ouvertureOpen ||
        clotureOpen ||
        mouvementOpen ||
        retourOpen ||
        balanceOpen ||
        noteOpen ||
        customizeOpen
      ) {
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      const nowMs = Date.now();
      if (nowMs - lastTime > 150) buffer = "";
      lastTime = nowMs;
      if (e.key === "Enter" && buffer.trim().length >= 2) {
        e.preventDefault();
        const code = buffer.trim();
        buffer = "";
        processScannedCode(code);
      } else if (e.key.length === 1) {
        buffer += e.key;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  // --- HELD TICKETS ---
  const handleHoldNewTicket = () => {
    const next = makeEmptyTicket(ticketCounter, currentTicket.serviceMode);
    setTicketCounter((c) => c + 1);
    setTickets((prev) => [...prev, next]);
    setActiveTicketId(next.id);
    setSelectedLineKey(null);
    setNumpadBuffer("");
    toast(
      currentTicket.items.length > 0
        ? `${currentTicket.label} mis en attente`
        : `${next.label} ouvert`,
      "info"
    );
  };

  // --- NUMPAD ---
  const handleNumpadKey = (k: string) => {
    if (k === "CL") {
      setNumpadBuffer("");
      return;
    }
    if (k === "BKSP") {
      setNumpadBuffer((prev) => prev.slice(0, -1));
      return;
    }
    if (k === "ENTER") {
      const val = numpadBuffer.trim();
      if (!val) return;
      const byIdOrRef = products.find(
        (p) =>
          String(p.id) === val ||
          p.ref.toLowerCase() === val.toLowerCase() ||
          (p.code_barre && p.code_barre === val)
      );
      if (byIdOrRef) {
        setNumpadBuffer("");
        handleTileClick(byIdOrRef);
        return;
      }
      // Otherwise apply as qty to selected line
      const qtyNum = parseFloat(val);
      if (selectedLineKey && !Number.isNaN(qtyNum) && qtyNum > 0) {
        updateCurrentTicket((t) => ({
          ...t,
          items: t.items.map((l) =>
            l.key === selectedLineKey ? { ...l, quantite: qtyNum } : l
          ),
        }));
        setNumpadBuffer("");
        toast(`Quantité mise à jour : ${qtyNum}`, "info");
        return;
      }
      toast("Article #ID introuvable", "warning");
      return;
    }
    setNumpadBuffer((prev) => (prev.length >= 8 ? prev : prev + k));
  };

  // --- SETTLEMENT ---
  const openSettlement = (method: PosTenderMethod) => {
    if (!activeSession) {
      setOuvertureOpen(true);
      toast("Ouvrez d'abord une session de caisse", "warning");
      return;
    }
    if (currentTicket.items.length === 0) {
      toast("Le ticket est vide", "warning");
      return;
    }
    const typed = numpadBuffer ? parseFloat(numpadBuffer) : null;
    if (
      method === "especes" &&
      typed &&
      typed >= totals.totalTtc &&
      totals.totalTtc > 0
    ) {
      setNumpadBuffer("");
      void submitTicket({
        modeReglement: "especes",
        montantPaye: typed,
      });
      return;
    }
    setSettlementMethod(method);
    setSettlementInitialCash(typed && typed > 0 ? typed : null);
    setNumpadBuffer("");
    setSettlementOpen(true);
  };

  const submitTicket = async (payload: {
    modeReglement: CaisseModeReglement;
    montantPaye: number;
    paiementsPartiels?: PaiementPartiel[];
    bonAchatReference?: string;
  }) => {
    if (!activeSession || currentTicket.items.length === 0) return;
    setSubmitting(true);

    const lignes = currentTicket.items.map((l) => ({
      produitId: l.produitId,
      ref: l.ref,
      designation: l.comped ? `[OFFERT] ${l.designation}` : l.designation,
      prixUnitaireHt: l.comped ? 0 : l.prixUnitaireHt,
      prixUnitaireTtc: l.comped ? 0 : l.prixUnitaireTtc,
      quantite: l.quantite,
      tvaRate: l.tvaRate,
      remisePourcent: l.remisePourcent,
    }));

    const ticketNotes = [
      `Mode: ${getServiceLabel(currentTicket.serviceMode)}`,
      currentTicket.items
        .filter((l) => l.note)
        .map((l) => `${l.designation}: ${l.note}`)
        .join(" | "),
    ]
      .filter(Boolean)
      .join(" · ");

    try {
      if (!navigator.onLine) {
        const offlineTicket: OfflineTicketRecord = {
          offlineId: `OFF-${Date.now()}`,
          timestamp: Date.now(),
          sessionId: activeSession.id,
          branchId: selectedBranchId,
          clientId: currentTicket.clientId,
          clientNom: currentTicket.clientNom,
          lignes,
          remiseGlobale: totals.remiseAmount,
          modeReglement: payload.modeReglement,
          montantPaye: payload.montantPaye,
          paiementsPartiels: payload.paiementsPartiels,
          totalTtc: totals.totalTtc,
          synced: false,
        };
        await enqueueOfflineTicket(offlineTicket);
        setQueuedOfflineCount((c) => c + 1);
        setLastPaidItems(currentTicket.items);
        setSettlementOpen(false);
        updateCurrentTicket((t) => ({ ...t, items: [], remisePercent: 0 }));
        setNegativeMode(false);
        if (soundOn) playPosSuccessSound();
        toast("Hors-ligne : ticket enregistré localement", "warning");
        return;
      }

      const res = await enregistrerTicketCaisseAction({
        sessionId: activeSession.id,
        branchId: selectedBranchId,
        clientId: currentTicket.clientId,
        clientNom: currentTicket.clientNom,
        commercialId: currentTicket.commercialId,
        lignes,
        remiseGlobale: totals.remiseAmount,
        modeReglement: payload.modeReglement,
        montantPaye: payload.montantPaye,
        paiementsPartiels: payload.paiementsPartiels,
        detailsReglementJson: payload.bonAchatReference
          ? JSON.stringify({ bon_achat_ref: payload.bonAchatReference })
          : undefined,
        notes: ticketNotes,
      });

      if (!res?.success || !res.ticket) {
        toast(res?.error || "Erreur lors de l'encaissement", "error");
        return;
      }

      setLastPaidItems(currentTicket.items);
      setLastCompletedTicket(res.ticket);
      setSettlementOpen(false);
      setReceiptOpen(true);
      setNegativeMode(false);
      setSelectedLineKey(null);

      // Update live session KPIs locally
      setActiveSession((prev) =>
        prev
          ? {
              ...prev,
              nb_tickets: (prev.nb_tickets || 0) + 1,
              total_ventes_ttc:
                Number(prev.total_ventes_ttc || 0) + Number(res.ticket!.total_ttc || 0),
              total_especes:
                payload.modeReglement === "especes"
                  ? Number(prev.total_especes || 0) + Number(res.ticket!.total_ttc || 0)
                  : prev.total_especes,
            }
          : prev
      );

      // Clear active ticket or switch cleanly
      updateCurrentTicket((t) => ({ ...t, items: [], remisePercent: 0 }));
      if (soundOn) playPosSuccessSound();
      toast(`Encaissé · ${res.ticket.numero_ticket}`, "success");
    } catch {
      toast("Erreur réseau lors de la validation", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRepeatLast = () => {
    if (lastPaidItems.length === 0) {
      toast("Aucun ticket précédent à répéter", "warning");
      return;
    }
    updateCurrentTicket((t) => ({
      ...t,
      items: lastPaidItems.map((l, idx) => ({
        ...l,
        key: `repeat-${Date.now()}-${idx}`,
      })),
    }));
    if (soundOn) playPosAddSound();
    toast(`${lastPaidItems.length} article(s) restaurés`, "success");
  };

  const isCompactTile = config.gridCols >= 8;

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[var(--background)] text-[var(--foreground)] select-none">
      {/* Live Toast */}
      {toastMsg ? (
        <div
          className={cn(
            "pointer-events-none fixed left-1/2 bottom-6 z-[1200] -translate-x-1/2 rounded-full border px-4 py-1.5 text-xs font-semibold shadow-lg transition-all",
            toastMsg.tone === "success"
              ? "border-emerald-500/30 bg-emerald-600 text-white"
              : toastMsg.tone === "warning"
              ? "border-amber-500/30 bg-amber-500 text-white"
              : toastMsg.tone === "error"
              ? "border-rose-500/30 bg-rose-600 text-white"
              : "border-[var(--border)] bg-[var(--card)] text-[var(--foreground)]"
          )}
        >
          {toastMsg.text}
        </div>
      ) : null}

      {/* 1. Dedicated Fullscreen POS Top Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 overflow-x-auto border-b border-[var(--border)] bg-[var(--card)] px-3 sm:px-4">
        {/* Brand & Clock */}
        <div className="flex min-w-0 shrink-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] shadow-sm">
            <ShoppingBag className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="max-w-[140px] truncate text-[13px] font-semibold tracking-tight sm:max-w-[190px]">
                {activeBranchName}
              </span>
              {activeSession ? (
                <button
                  type="button"
                  onClick={() => setClotureOpen(true)}
                  className="hidden items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10.5px] font-medium text-emerald-700 hover:bg-emerald-500/15 sm:inline-flex"
                  title="Ouvrir le rapport X / Clôture Z"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {activeSession.numero_session}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setOuvertureOpen(true)}
                  className="hidden items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10.5px] font-medium text-amber-700 sm:inline-flex"
                >
                  Session fermée
                </button>
              )}
            </div>
            <p className="hidden tabular-nums-lining text-[10.5px] text-[var(--muted)] lg:block">
              {now.toLocaleDateString("fr-FR", {
                weekday: "short",
                day: "2-digit",
                month: "short",
              })}{" "}
              ·{" "}
              {now.toLocaleTimeString("fr-FR", {
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              · {currentUserName}
            </p>
          </div>
        </div>

        {/* Center Service Mode Controls */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="clinicos-segmented hidden sm:inline-flex">
            {(
              [
                ["comptoir", "Comptoir"],
                ["emporter", "À emporter"],
                ["livraison", "Livraison"],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                data-active={currentTicket.serviceMode === mode}
                onClick={() =>
                  updateCurrentTicket((t) => ({ ...t, serviceMode: mode }))
                }
                className="clinicos-segmented-tab whitespace-nowrap px-3"
              >
                {label}
              </button>
            ))}
          </div>

          {branches.length > 1 ? (
            <div className="hidden w-40 xl:block">
              <Select
                value={String(selectedBranchId)}
                onValueChange={(val) => setSelectedBranchId(Number(val))}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => setMouvementOpen(true)}
            title="Entrée / Sortie de caisse"
            className="motion-press hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 text-xs font-medium text-[var(--foreground)] hover:border-[var(--accent)]/40 md:inline-flex"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>Tiroir</span>
          </button>
        </div>

        {/* Right: Density (4/5/6/8/10), Customizer, Photos, Sound, Network, Exit */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div
            className="clinicos-segmented hidden lg:inline-flex"
            title="Articles par ligne"
          >
            {([4, 5, 6, 8, 10] as const).map((cols) => (
              <button
                key={cols}
                type="button"
                data-active={config.gridCols === cols}
                onClick={() => updateConfig("gridCols", cols)}
                className="clinicos-segmented-tab min-w-[28px] px-1.5 tabular-nums-lining"
              >
                {cols}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            title="Personnaliser le terminal"
            className="motion-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:border-[var(--accent)]/40"
          >
            <Settings className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => updateConfig("showPhotos", !config.showPhotos)}
            title="Afficher / masquer photos"
            className={cn(
              "motion-press hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border sm:inline-flex",
              config.showPhotos
                ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
                : "border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:border-[var(--accent)]/40"
            )}
          >
            <ImageIcon className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !soundOn;
              setSoundOn(next);
              setPosSoundEnabled(next);
            }}
            title={soundOn ? "Couper le son" : "Activer le son"}
            className="motion-press inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:border-[var(--accent)]/40"
          >
            {soundOn ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4 text-[var(--muted)]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (queuedOfflineCount > 0 && isOnline) void handleSyncOfflineTickets();
            }}
            title={
              isOnline
                ? queuedOfflineCount > 0
                  ? `${queuedOfflineCount} ticket(s) à synchroniser`
                  : "En ligne"
                : "Mode hors-ligne actif"
            }
            className={cn(
              "hidden h-9 items-center gap-1 rounded-lg border px-2 text-[11px] font-medium md:inline-flex",
              isOnline
                ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700"
                : "border-rose-500/30 bg-rose-500/10 text-rose-700"
            )}
          >
            {isOnline ? (
              <Wifi className="h-3.5 w-3.5" />
            ) : (
              <WifiOff className="h-3.5 w-3.5" />
            )}
            {queuedOfflineCount > 0 ? (
              <span className="tabular-nums-lining">{queuedOfflineCount}</span>
            ) : null}
          </button>

          <Link
            href="/dashboard"
            className="motion-press inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 text-xs font-medium text-[var(--foreground)] hover:border-[var(--accent)]/40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">ERP</span>
          </Link>
        </div>
      </header>

      {/* 2. Main Fullscreen Split Terminal */}
      <div
        className={cn(
          "flex min-h-0 flex-1 overflow-hidden",
          config.ticketSide === "left" && "lg:flex-row-reverse"
        )}
      >
        {/* CATALOG PANE */}
        <section
          className={cn(
            "min-w-0 flex-1 flex-col",
            mobileView === "cart" ? "hidden lg:flex" : "flex"
          )}
        >
          {/* Search & Scan Strip */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--card)]/90 px-3.5 py-2">
            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && searchQuery.trim()) {
                    e.preventDefault();
                    processScannedCode(searchQuery);
                  }
                }}
                placeholder="Rechercher nom, référence, code-barres ou #ID..."
                className={cn(
                  "h-9 w-full rounded-lg border bg-[var(--surface-soft)] pl-9 pr-8 text-xs text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:bg-[var(--card)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15",
                  barcodeFlash ? "border-emerald-500 ring-2 ring-emerald-500/20" : "border-[var(--border)]"
                )}
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Effacer recherche"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--foreground)]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <Barcode className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]/60" />
              )}
            </div>
            <span className="hidden text-[11.5px] text-[var(--muted)] md:inline">
              <strong className="tabular-nums-lining font-semibold text-[var(--foreground)]">
                {filteredProducts.length}
              </strong>{" "}
              articles · F2 Attente · F4 Balance · F8 Espèces
            </span>
          </div>

          {/* Product Matrix */}
          <div className="flex-1 overflow-y-auto p-3">
            {filteredProducts.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-xs text-[var(--muted)]">
                <Search className="mb-2 h-7 w-7 opacity-40" />
                Aucun article trouvé pour « {searchQuery} ».
              </div>
            ) : (
              <div className={cn("grid gap-2", GRID_COL_CLASSES[config.gridCols])}>
                {filteredProducts.map((item) => {
                  const inCartQty = cartQtyByProduct[item.id] || 0;
                  const outOfStock = item.stock_actuel <= 0;
                  const showPhoto =
                    config.showPhotos && !isCompactTile && Boolean(item.image_url);

                  return (
                    <article
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleTileClick(item)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleTileClick(item);
                        }
                      }}
                      className={cn(
                        "haloui-card group relative flex min-w-0 cursor-pointer select-none flex-col justify-between overflow-hidden rounded-xl border transition-[border-color,background-color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
                        TILE_HEIGHT_CLASSES[config.tileSize],
                        inCartQty > 0
                          ? "border-[var(--accent)] bg-[var(--accent)]/[0.06]"
                          : "hover:border-[var(--accent)]/45",
                        outOfStock && inCartQty === 0 && "opacity-75"
                      )}
                    >
                      {showPhoto ? (
                        <div className="relative mb-2 aspect-[4/3] w-full overflow-hidden rounded-lg bg-[var(--surface-soft)]">
                          <img
                            src={item.image_url}
                            alt={item.designation}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                          />
                          {inCartQty > 0 ? (
                            <span className="tabular-nums-lining absolute end-1.5 top-1.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--accent)] px-1.5 text-[10.5px] font-semibold text-[var(--accent-foreground)] shadow">
                              {inCartQty}
                            </span>
                          ) : null}
                        </div>
                      ) : null}

                      <div className="flex items-start justify-between gap-1">
                        <h3
                          className={cn(
                            "line-clamp-2 font-medium leading-snug text-[var(--foreground)]",
                            isCompactTile ? "text-[11px]" : "text-[12.5px]"
                          )}
                        >
                          {item.designation}
                        </h3>
                        {!showPhoto && inCartQty > 0 ? (
                          <span className="tabular-nums-lining shrink-0 rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-foreground)]">
                            {inCartQty}
                          </span>
                        ) : null}
                      </div>

                      <div className="mt-2 flex items-end justify-between gap-1">
                        <span
                          className={cn(
                            "tabular-nums-lining font-semibold text-[var(--accent)]",
                            isCompactTile ? "text-[11px]" : "text-xs"
                          )}
                        >
                          {formatNumber(item.prix_ttc)} DH
                        </span>
                        {config.showItemIds ? (
                          <span className="tabular-nums-lining rounded bg-[var(--surface-soft)] px-1 py-0.5 text-[9.5px] font-medium text-[var(--muted)]">
                            #{item.id}
                          </span>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Horizontal Resize Handle for Categories */}
          <div
            role="separator"
            aria-orientation="horizontal"
            onPointerDown={(e) => startResize("categoryHeight", e)}
            onDoubleClick={() =>
              updateConfig("categorySectionHeight", DEFAULT_CONFIG.categorySectionHeight)
            }
            title="Glisser pour redimensionner les catégories (double-clic pour réinitialiser)"
            className="group flex h-2 shrink-0 cursor-row-resize items-center justify-center border-t border-[var(--border)] bg-[var(--surface-soft)] transition hover:bg-[var(--accent)]/15"
          >
            <div className="h-1 w-12 rounded-full bg-[var(--border-strong)] transition group-hover:bg-[var(--accent)]" />
          </div>

          {/* Configurable Categories Grid + Paginator */}
          <div
            style={{ height: `${config.categorySectionHeight}px` }}
            className="flex shrink-0 items-stretch gap-2 bg-[var(--card)] px-3 py-2"
          >
            <div className="grid flex-1 grid-cols-3 gap-1.5 sm:grid-cols-5">
              {pagedCategories.map((cat) => {
                const Icon = getCategoryIcon(cat.id);
                const isActive = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={cn(
                      "motion-press flex h-full items-center justify-between gap-1.5 whitespace-nowrap rounded-lg border px-2.5 font-medium transition-colors",
                      CATEGORY_SIZE_CLASSES[config.categorySize],
                      isActive
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)] shadow-sm"
                        : "border-[var(--border)] bg-[var(--surface-soft)] text-[var(--foreground)] hover:border-[var(--accent)]/40"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <span
                      className={cn(
                        "tabular-nums-lining shrink-0 rounded-full px-1.5 py-0.5 text-[10px]",
                        isActive ? "bg-white/20 text-white" : "bg-[var(--card)] text-[var(--muted)]"
                      )}
                    >
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {categories.length > categoryPageSize ? (
              <div className="flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  disabled={categoryPage === 0}
                  onClick={() => setCategoryPage((p) => Math.max(0, p - 1))}
                  className="flex min-w-[36px] flex-1 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--foreground)] disabled:opacity-30"
                  aria-label="Catégories précédentes"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={categoryPage >= maxCategoryPage}
                  onClick={() => setCategoryPage((p) => Math.min(maxCategoryPage, p + 1))}
                  className="flex min-w-[36px] flex-1 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-soft)] text-[var(--foreground)] disabled:opacity-30"
                  aria-label="Catégories suivantes"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            ) : null}
          </div>

          {/* 1-Row Core Bar (Fonctions / Mode / Balance / En cours / Paiement) */}
          <div className="grid shrink-0 grid-cols-2 gap-1.5 border-t border-[var(--border)] bg-[var(--surface-soft)] px-3 py-2 sm:grid-cols-5">
            <button
              type="button"
              onClick={() => setFunctionsOpen(true)}
              className={cn(
                "motion-press flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold transition-colors",
                negativeMode || currentTicket.remisePercent > 0
                  ? "border-[var(--accent)] bg-[var(--accent)]/12 text-[var(--accent)]"
                  : "border-[var(--accent)]/30 bg-[var(--accent)]/10 text-[var(--accent)] hover:bg-[var(--accent)]/15"
              )}
            >
              <Settings className="h-4 w-4 shrink-0" />
              <span>Fonctions</span>
              {negativeMode || currentTicket.remisePercent > 0 ? (
                <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] text-[var(--accent-foreground)]">
                  {(negativeMode ? 1 : 0) + (currentTicket.remisePercent > 0 ? 1 : 0)}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={() =>
                updateCurrentTicket((t) => ({
                  ...t,
                  serviceMode:
                    t.serviceMode === "comptoir"
                      ? "emporter"
                      : t.serviceMode === "emporter"
                      ? "livraison"
                      : "comptoir",
                }))
              }
              className="motion-press flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 text-xs font-medium text-[var(--foreground)] hover:border-[var(--accent)]/40"
            >
              <ShoppingBag className="h-4 w-4 shrink-0 text-[var(--muted)]" />
              <span>{getServiceLabel(currentTicket.serviceMode)}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setBalanceProduct(null);
                setBalanceOpen(true);
              }}
              className="motion-press flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 text-xs font-medium text-[var(--foreground)] hover:border-[var(--accent)]/40"
            >
              <Scale className="h-4 w-4 shrink-0 text-[var(--muted)]" />
              <span>Balance</span>
            </button>

            <button
              type="button"
              onClick={() => setRunningOrdersOpen(true)}
              className="motion-press flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5 text-xs font-medium text-[var(--foreground)] hover:border-[var(--accent)]/40"
            >
              <Clock className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span>En cours ({heldWithItemsCount})</span>
            </button>

            <button
              type="button"
              onClick={() => openSettlement("especes")}
              className="motion-press col-span-2 flex h-12 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[var(--accent)] px-2.5 text-xs font-semibold text-[var(--accent-foreground)] shadow-sm hover:opacity-95 sm:col-span-1"
            >
              <Wallet className="h-4 w-4 shrink-0" />
              <span>Paiement</span>
            </button>
          </div>

          {/* Mobile Bottom Bar */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--card)] px-4 py-2.5 lg:hidden">
            <div className="leading-tight">
              <span className="block text-[11px] text-[var(--muted)]">
                {totals.totalItems} article(s)
              </span>
              <span className="tabular-nums-lining text-base font-semibold">
                {formatNumber(totals.totalTtc)} MAD
              </span>
            </div>
            <Button
              type="button"
              variant="primary"
              onClick={() => setMobileView("cart")}
            >
              Voir ticket & Payer
            </Button>
          </div>
        </section>

        {/* Vertical Resize Handle */}
        <div
          role="separator"
          aria-orientation="vertical"
          onPointerDown={(e) => startResize("ticketWidth", e)}
          onDoubleClick={() => updateConfig("ticketWidth", DEFAULT_CONFIG.ticketWidth)}
          title="Glisser pour redimensionner le ticket (double-clic pour réinitialiser)"
          className="group hidden w-2 shrink-0 cursor-col-resize items-center justify-center border-x border-[var(--border)] bg-[var(--surface-soft)] transition hover:bg-[var(--accent)]/15 lg:flex"
        >
          <div className="h-12 w-1 rounded-full bg-[var(--border-strong)] transition group-hover:bg-[var(--accent)]" />
        </div>

        {/* TICKET SIDEBAR + CALCULATOR */}
        <aside
          style={{ "--ticket-w": `${config.ticketWidth}px` } as React.CSSProperties}
          className={cn(
            "shrink-0 flex-col bg-[var(--card)]",
            mobileView === "cart"
              ? "flex w-full lg:w-[var(--ticket-w)]"
              : "hidden lg:flex lg:w-[var(--ticket-w)]"
          )}
        >
          {/* Ticket Context Header */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] px-3 py-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMobileView("menu")}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] px-2 text-xs font-medium lg:hidden"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Catalogue
              </button>
              <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--foreground)]">
                {currentTicket.label}
              </span>
              <span className="tabular-nums-lining inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--accent)]/12 px-1.5 text-[11px] font-semibold text-[var(--accent)]">
                {totals.totalItems}
              </span>
              {negativeMode ? (
                <span className="rounded bg-rose-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600">
                  NÉG
                </span>
              ) : null}
              {currentTicket.remisePercent > 0 ? (
                <span className="rounded bg-[var(--accent)]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                  -{currentTicket.remisePercent}%
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-1.5">
              <div className="w-[140px]">
                <Select
                  value={currentTicket.clientId ? String(currentTicket.clientId) : "comptoir"}
                  onValueChange={(val) => {
                    if (val === "comptoir") {
                      updateCurrentTicket((t) => ({
                        ...t,
                        clientId: null,
                        clientNom: "Client Comptoir",
                      }));
                    } else {
                      const c = clients.find((x) => String(x.id) === val);
                      updateCurrentTicket((t) => ({
                        ...t,
                        clientId: c?.id || null,
                        clientNom: c?.name || "Client Comptoir",
                      }));
                    }
                  }}
                >
                  <SelectTrigger className="h-8 text-[11.5px]">
                    <User className="mr-1 h-3 w-3 shrink-0 text-[var(--muted)]" />
                    <SelectValue placeholder="Client" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="comptoir">Client Comptoir</SelectItem>
                    {clients.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {currentTicket.items.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    updateCurrentTicket((t) => ({
                      ...t,
                      items: [],
                      remisePercent: 0,
                    }));
                    setSelectedLineKey(null);
                    setNegativeMode(false);
                    if (soundOn) playPosRemoveSound();
                  }}
                  title="Vider le ticket"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          {/* Column Headers */}
          <div className="grid grid-cols-12 border-b border-[var(--border)] bg-[var(--surface-soft)] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
            <span className="col-span-6">Article</span>
            <span className="col-span-3 text-center">Qté</span>
            <span className="col-span-3 text-right">Total</span>
          </div>

          {/* Cart Lines */}
          <div className="flex-1 divide-y divide-[var(--border)]/70 overflow-y-auto">
            {currentTicket.items.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-6 text-center text-xs text-[var(--muted)]">
                <FileText className="mb-2 h-7 w-7 opacity-35" />
                Touchez un article, scannez un code-barres ou saisissez un #ID sur le pavé numérique.
              </div>
            ) : (
              currentTicket.items.map((line) => {
                const isSelected = selectedLineKey === line.key;
                return (
                  <div
                    key={line.key}
                    onClick={() => setSelectedLineKey(line.key)}
                    className={cn(
                      "cursor-pointer px-3 py-2 text-[12.5px] transition-colors",
                      isSelected
                        ? "bg-[var(--accent)]/[0.07]"
                        : "hover:bg-[var(--surface-soft)]/70"
                    )}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="min-w-0 flex-1 truncate font-medium text-[var(--foreground)]">
                        {line.designation}
                      </span>

                      <div className="inline-flex shrink-0 items-center rounded-md border border-[var(--border)] bg-[var(--surface-soft)] p-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateCurrentTicket((t) => ({
                              ...t,
                              items: t.items
                                .map((l) =>
                                  l.key === line.key
                                    ? { ...l, quantite: Math.max(0, l.quantite - 1) }
                                    : l
                                )
                                .filter((l) => l.quantite > 0),
                            }));
                            if (soundOn) playPosRemoveSound();
                          }}
                          className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--card)]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="tabular-nums-lining min-w-[24px] text-center text-[11.5px] font-semibold">
                          {line.quantite}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateCurrentTicket((t) => ({
                              ...t,
                              items: t.items.map((l) =>
                                l.key === line.key
                                  ? { ...l, quantite: l.quantite + 1 }
                                  : l
                              ),
                            }));
                            if (soundOn) playPosAddSound();
                          }}
                          className="flex h-6 w-6 items-center justify-center rounded hover:bg-[var(--card)]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLineKey(line.key);
                          setNoteDraft(line.note || "");
                          setNoteOpen(true);
                        }}
                        title="Note ligne"
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded transition-colors",
                          line.note
                            ? "bg-[var(--accent)]/12 text-[var(--accent)]"
                            : "text-[var(--muted)] hover:bg-[var(--surface-soft)]"
                        )}
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateCurrentTicket((t) => ({
                            ...t,
                            items: t.items.filter((l) => l.key !== line.key),
                          }));
                          if (selectedLineKey === line.key) setSelectedLineKey(null);
                          if (soundOn) playPosRemoveSound();
                        }}
                        title="Supprimer"
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-[var(--muted)] hover:bg-rose-500/10 hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>

                      <span className="tabular-nums-lining min-w-[54px] shrink-0 text-right font-semibold">
                        {line.comped
                          ? "OFFERT"
                          : formatNumber(
                              line.quantite *
                                line.prixUnitaireTtc *
                                (1 - (line.remisePourcent || 0) / 100)
                            )}
                      </span>
                    </div>
                    {line.note ? (
                      <div className="mt-0.5 pl-1 text-[10.5px] text-[var(--accent)]">
                        ↳ {line.note}
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>

          {/* Totals, Hold/Return/Print & 5 Direct Tenders */}
          <div className="space-y-2 border-t border-[var(--border)] bg-[var(--surface-soft)]/70 p-2.5">
            <div className="space-y-0.5 text-[11px] text-[var(--muted)]">
              <div className="flex justify-between">
                <span>HT</span>
                <span className="tabular-nums-lining">
                  {formatNumber(totals.totalHt)} MAD
                </span>
              </div>
              {totals.remiseAmount > 0 ? (
                <div className="flex justify-between text-emerald-600">
                  <span>Remise ({currentTicket.remisePercent}%)</span>
                  <span className="tabular-nums-lining">
                    -{formatNumber(totals.remiseAmount)} MAD
                  </span>
                </div>
              ) : null}
              <div className="flex items-baseline justify-between pt-1 text-[var(--foreground)]">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                  Total TTC
                </span>
                <span className="tabular-nums-lining text-lg font-bold tracking-tight">
                  {formatNumber(totals.totalTtc)} MAD
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={handleHoldNewTicket}
                className="motion-press flex h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[11.5px] font-medium text-[var(--foreground)] hover:border-[var(--accent)]/40"
              >
                <PauseCircle className="h-3.5 w-3.5 text-amber-600" />
                <span>Attente</span>
              </button>
              <button
                type="button"
                onClick={() => setRetourOpen(true)}
                className="motion-press flex h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[11.5px] font-medium text-[var(--foreground)] hover:border-[var(--accent)]/40"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[var(--muted)]" />
                <span>Retour</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (lastCompletedTicket) {
                    setReceiptOpen(true);
                  } else {
                    toast("Aucun ticket validé à réimprimer", "info");
                  }
                }}
                className="motion-press flex h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[11.5px] font-medium text-[var(--foreground)] hover:border-[var(--accent)]/40"
              >
                <Printer className="h-3.5 w-3.5 text-[var(--muted)]" />
                <span>Ticket</span>
              </button>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              <button
                type="button"
                onClick={() => openSettlement("especes")}
                className="motion-press flex h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] shadow-sm hover:opacity-95"
              >
                <Banknote className="h-4 w-4" />
                <span className="text-[10.5px] font-semibold leading-none">
                  Espèces
                </span>
              </button>
              {(
                [
                  ["carte", "Carte", CreditCard],
                  ["cheque", "Chèque", FileText],
                  ["bon_achat", "Bon", Gift],
                  ["virement", "Multi", PieChart],
                ] as const
              ).map(([method, label, Icon]) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => openSettlement(method)}
                  className="motion-press flex h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:border-[var(--accent)]/40"
                >
                  <Icon className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span className="text-[10.5px] font-medium leading-none">
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Precision Calculator / Numpad */}
          {config.showNumpad ? (
            <>
              <div
                role="separator"
                aria-orientation="horizontal"
                onPointerDown={(e) => startResize("numpadHeight", e)}
                onDoubleClick={() =>
                  updateConfig("numpadHeight", DEFAULT_CONFIG.numpadHeight)
                }
                title="Glisser pour redimensionner le pavé numérique"
                className="group flex h-2 shrink-0 cursor-row-resize items-center justify-center border-t border-[var(--border)] bg-[var(--surface-soft)] transition hover:bg-[var(--accent)]/15"
              >
                <div className="h-1 w-12 rounded-full bg-[var(--border-strong)] transition group-hover:bg-[var(--accent)]" />
              </div>
              <div
                style={{ height: `${config.numpadHeight}px` }}
                className="flex shrink-0 flex-col gap-1.5 bg-[var(--surface-soft)] p-2.5"
              >
                <div className="flex h-8 shrink-0 items-center justify-between rounded-lg border border-[var(--border)] bg-[var(--card)] px-2.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Qté / #ID / Espèces
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="tabular-nums-lining text-sm font-bold text-[var(--accent)]">
                      {numpadBuffer || "0"}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleNumpadKey("BKSP")}
                      aria-label="Effacer"
                      className="flex h-6 w-6 items-center justify-center rounded text-[var(--muted)] hover:bg-[var(--surface-soft)]"
                    >
                      <Delete className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid min-h-0 flex-1 grid-cols-4 grid-rows-4 gap-1.5">
                  {["7", "8", "9"].map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => handleNumpadKey(k)}
                      className="motion-press tabular-nums-lining h-full rounded-lg border border-[var(--border)] bg-[var(--card)] text-sm font-semibold text-[var(--foreground)] hover:border-[var(--accent)]/40"
                    >
                      {k}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setDiscountOpen(true)}
                    className="motion-press flex h-full items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[11px] font-semibold text-[var(--foreground)] hover:border-[var(--accent)]/40"
                  >
                    <Percent className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>Remise</span>
                  </button>

                  {["4", "5", "6"].map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => handleNumpadKey(k)}
                      className="motion-press tabular-nums-lining h-full rounded-lg border border-[var(--border)] bg-[var(--card)] text-sm font-semibold text-[var(--foreground)] hover:border-[var(--accent)]/40"
                    >
                      {k}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setMouvementOpen(true)}
                    className="motion-press flex h-full items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[11px] font-semibold text-[var(--foreground)] hover:border-[var(--accent)]/40"
                  >
                    <Lock className="h-3.5 w-3.5 text-[var(--muted)]" />
                    <span>Caisse</span>
                  </button>

                  {["1", "2", "3"].map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => handleNumpadKey(k)}
                      className="motion-press tabular-nums-lining h-full rounded-lg border border-[var(--border)] bg-[var(--card)] text-sm font-semibold text-[var(--foreground)] hover:border-[var(--accent)]/40"
                    >
                      {k}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleNumpadKey("ENTER")}
                    className="motion-press row-span-2 flex flex-col items-center justify-center gap-0.5 rounded-lg bg-[var(--accent)] text-xs font-bold text-[var(--accent-foreground)] shadow-sm hover:opacity-95"
                  >
                    <CheckCircle2 className="h-4.5 w-4.5" />
                    <span>OK</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleNumpadKey("CL")}
                    className="motion-press flex h-full items-center justify-center rounded-lg border border-rose-500/25 bg-rose-500/10 text-[11px] font-semibold text-rose-600"
                  >
                    CL
                  </button>
                  {["0", "."].map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => handleNumpadKey(k)}
                      className="motion-press tabular-nums-lining h-full rounded-lg border border-[var(--border)] bg-[var(--card)] text-sm font-semibold text-[var(--foreground)] hover:border-[var(--accent)]/40"
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </aside>
      </div>

      {/* --- MODALS --- */}

      {/* Multi-Tender Settlement Drawer */}
      <PosSettlementDrawer
        open={settlementOpen}
        onClose={() => setSettlementOpen(false)}
        total={totals.totalTtc}
        currencySymbol="MAD"
        initialMethod={settlementMethod}
        initialCashAmount={settlementInitialCash}
        submitting={submitting}
        onConfirm={submitTicket}
      />

      {/* Held / Running Tickets (En cours) */}
      <Modal
        opened={runningOrdersOpen}
        onClose={() => setRunningOrdersOpen(false)}
        title={`Tickets en attente (${tickets.length})`}
        size="md"
        radius="lg"
      >
        <div className="space-y-2">
          {tickets.map((t) => {
            const sum = t.items.reduce(
              (acc, l) => acc + (l.comped ? 0 : l.quantite * l.prixUnitaireTtc),
              0
            );
            const active = t.id === currentTicket.id;
            return (
              <div
                key={t.id}
                onClick={() => {
                  setActiveTicketId(t.id);
                  setRunningOrdersOpen(false);
                }}
                className={cn(
                  "flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2.5 text-xs transition-colors",
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)]/[0.06]"
                    : "border-[var(--border)] bg-[var(--card)] hover:border-[var(--accent)]/40"
                )}
              >
                <div>
                  <div className="flex items-center gap-2 font-semibold text-[var(--foreground)]">
                    <span>{t.label}</span>
                    <span className="rounded bg-[var(--surface-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted)]">
                      {getServiceLabel(t.serviceMode)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                    {t.clientNom} · {t.items.length} ligne(s) · {t.createdAt}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="tabular-nums-lining font-semibold text-[var(--accent)]">
                    {formatNumber(sum)} MAD
                  </span>
                  {tickets.length > 1 ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const remaining = tickets.filter((x) => x.id !== t.id);
                        setTickets(remaining);
                        if (activeTicketId === t.id) {
                          setActiveTicketId(remaining[0].id);
                        }
                      }}
                      className="rounded p-1 text-[var(--muted)] hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={() => {
              handleHoldNewTicket();
              setRunningOrdersOpen(false);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Nouveau ticket
          </Button>
        </div>
      </Modal>

      {/* All-Click Fonctions Modal */}
      <Modal
        opened={functionsOpen}
        onClose={() => setFunctionsOpen(false)}
        title="Fonctions POS"
        size="md"
        radius="lg"
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => {
              setFunctionsOpen(false);
              setNegativeMode((v) => !v);
            }}
            className={cn(
              "flex h-16 flex-col items-center justify-center gap-1 rounded-lg border text-xs font-medium",
              negativeMode
                ? "border-rose-500 bg-rose-500/10 text-rose-600"
                : "border-[var(--border)] bg-[var(--surface-soft)] hover:border-[var(--accent)]/40"
            )}
          >
            <Minus className="h-4.5 w-4.5" />
            <span>{negativeMode ? "Négatif (ON)" : "Mode Négatif"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFunctionsOpen(false);
              setDiscountOpen(true);
            }}
            className="flex h-16 flex-col items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-xs font-medium hover:border-[var(--accent)]/40"
          >
            <Percent className="h-4.5 w-4.5 text-[var(--accent)]" />
            <span>
              {currentTicket.remisePercent > 0
                ? `Remise (${currentTicket.remisePercent}%)`
                : "Remise %"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const targetKey =
                selectedLineKey ||
                currentTicket.items[currentTicket.items.length - 1]?.key;
              if (!targetKey) {
                toast("Sélectionnez une ligne d'abord", "warning");
                return;
              }
              updateCurrentTicket((t) => ({
                ...t,
                items: t.items.map((l) =>
                  l.key === targetKey ? { ...l, comped: !l.comped } : l
                ),
              }));
              setFunctionsOpen(false);
            }}
            className="flex h-16 flex-col items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-xs font-medium hover:border-[var(--accent)]/40"
          >
            <Gift className="h-4.5 w-4.5 text-[var(--accent)]" />
            <span>Offert ligne</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFunctionsOpen(false);
              handleRepeatLast();
            }}
            className="flex h-16 flex-col items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-xs font-medium hover:border-[var(--accent)]/40"
          >
            <RotateCcw className="h-4.5 w-4.5 text-[var(--accent)]" />
            <span>Répéter dernier</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFunctionsOpen(false);
              setBalanceProduct(null);
              setBalanceOpen(true);
            }}
            className="flex h-16 flex-col items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-xs font-medium hover:border-[var(--accent)]/40"
          >
            <Scale className="h-4.5 w-4.5 text-[var(--accent)]" />
            <span>Balance</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFunctionsOpen(false);
              setRetourOpen(true);
            }}
            className="flex h-16 flex-col items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-xs font-medium hover:border-[var(--accent)]/40"
          >
            <RotateCcw className="h-4.5 w-4.5 text-rose-500" />
            <span>Retours / Avoir</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFunctionsOpen(false);
              setMouvementOpen(true);
            }}
            className="flex h-14 items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] text-xs font-medium hover:border-[var(--accent)]/40 sm:col-span-3"
          >
            <ArrowLeftRight className="h-4 w-4 text-[var(--accent)]" />
            <span>Entrée / Sortie de caisse</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFunctionsOpen(false);
              if (activeSession) setClotureOpen(true);
              else setOuvertureOpen(true);
            }}
            className="flex h-14 items-center justify-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs font-semibold text-amber-700 hover:bg-amber-500/15 sm:col-span-3"
          >
            <Lock className="h-4 w-4" />
            <span>
              {activeSession ? "Rapport X / Clôture Z" : "Ouvrir la session"}
            </span>
          </button>

          {commerciaux.length > 0 ? (
            <div className="sm:col-span-3">
              <label className="mb-1 block text-[11px] font-medium text-[var(--muted)]">
                Commercial attribué
              </label>
              <Select
                value={
                  currentTicket.commercialId
                    ? String(currentTicket.commercialId)
                    : "none"
                }
                onValueChange={(val) =>
                  updateCurrentTicket((t) => ({
                    ...t,
                    commercialId: val === "none" ? null : Number(val),
                  }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Aucun" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Aucun</SelectItem>
                  {commerciaux.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => {
              setFunctionsOpen(false);
              setCustomizeOpen(true);
            }}
            className="col-span-2 flex h-12 items-center justify-center gap-2 rounded-lg border border-[var(--accent)]/30 bg-[var(--accent)]/10 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)]/15 sm:col-span-3"
          >
            <Settings className="h-4 w-4" />
            <span>Personnaliser l&apos;écran</span>
          </button>
        </div>
      </Modal>

      {/* Terminal Layout Customizer Modal */}
      <Modal
        opened={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title="Personnaliser le terminal POS"
        size="md"
        radius="lg"
      >
        <div className="space-y-4 text-xs">
          <div>
            <span className="mb-1.5 block font-medium text-[var(--muted)]">
              Articles par ligne
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {([4, 5, 6, 8, 10] as const).map((cols) => (
                <Button
                  key={cols}
                  type="button"
                  variant={config.gridCols === cols ? "primary" : "secondary"}
                  onClick={() => updateConfig("gridCols", cols)}
                >
                  {cols}
                </Button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block font-medium text-[var(--muted)]">
              Taille des cartes
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {(["compact", "standard", "large"] as const).map((sz) => (
                <Button
                  key={sz}
                  type="button"
                  variant={config.tileSize === sz ? "primary" : "secondary"}
                  onClick={() => updateConfig("tileSize", sz)}
                >
                  {sz === "compact"
                    ? "Compact"
                    : sz === "standard"
                    ? "Standard"
                    : "Grand"}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="mb-1.5 block font-medium text-[var(--muted)]">
                Lignes catégories
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {([1, 2, 3] as const).map((r) => (
                  <Button
                    key={r}
                    type="button"
                    variant={config.categoryRows === r ? "primary" : "secondary"}
                    onClick={() => {
                      setCategoryPage(0);
                      updateConfig("categoryRows", r);
                    }}
                  >
                    {r}
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <span className="mb-1.5 block font-medium text-[var(--muted)]">
                Position du ticket
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <Button
                  type="button"
                  variant={config.ticketSide === "left" ? "primary" : "secondary"}
                  onClick={() => updateConfig("ticketSide", "left")}
                >
                  Gauche
                </Button>
                <Button
                  type="button"
                  variant={config.ticketSide === "right" ? "primary" : "secondary"}
                  onClick={() => updateConfig("ticketSide", "right")}
                >
                  Droite
                </Button>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface-soft)] p-3">
            <div>
              <div className="mb-1 flex justify-between">
                <span>Largeur du ticket</span>
                <span className="tabular-nums-lining font-semibold text-[var(--accent)]">
                  {config.ticketWidth}px
                </span>
              </div>
              <input
                type="range"
                min={320}
                max={620}
                value={config.ticketWidth}
                onChange={(e) =>
                  updateConfig("ticketWidth", Number(e.target.value))
                }
                className="w-full accent-[var(--accent)]"
              />
            </div>
            <div>
              <div className="mb-1 flex justify-between">
                <span>Hauteur barre catégories</span>
                <span className="tabular-nums-lining font-semibold text-[var(--accent)]">
                  {config.categorySectionHeight}px
                </span>
              </div>
              <input
                type="range"
                min={56}
                max={180}
                value={config.categorySectionHeight}
                onChange={(e) =>
                  updateConfig("categorySectionHeight", Number(e.target.value))
                }
                className="w-full accent-[var(--accent)]"
              />
            </div>
            <div>
              <div className="mb-1 flex justify-between">
                <span>Hauteur pavé numérique</span>
                <span className="tabular-nums-lining font-semibold text-[var(--accent)]">
                  {config.numpadHeight}px
                </span>
              </div>
              <input
                type="range"
                min={175}
                max={340}
                value={config.numpadHeight}
                onChange={(e) =>
                  updateConfig("numpadHeight", Number(e.target.value))
                }
                className="w-full accent-[var(--accent)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <Button
              type="button"
              variant={config.showPhotos ? "primary" : "secondary"}
              onClick={() => updateConfig("showPhotos", !config.showPhotos)}
            >
              Photos: {config.showPhotos ? "ON" : "OFF"}
            </Button>
            <Button
              type="button"
              variant={config.showItemIds ? "primary" : "secondary"}
              onClick={() => updateConfig("showItemIds", !config.showItemIds)}
            >
              Tags #ID: {config.showItemIds ? "ON" : "OFF"}
            </Button>
            <Button
              type="button"
              variant={config.showNumpad ? "primary" : "secondary"}
              onClick={() => updateConfig("showNumpad", !config.showNumpad)}
            >
              Pavé num: {config.showNumpad ? "ON" : "OFF"}
            </Button>
            <Button
              type="button"
              variant={soundOn ? "primary" : "secondary"}
              onClick={() => {
                const next = !soundOn;
                setSoundOn(next);
                setPosSoundEnabled(next);
              }}
            >
              Son: {soundOn ? "ON" : "OFF"}
            </Button>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border)] pt-3">
            <Button type="button" variant="secondary" onClick={resetConfig}>
              Réinitialiser
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => setCustomizeOpen(false)}
            >
              Terminé
            </Button>
          </div>
        </div>
      </Modal>

      {/* Quick Discount Modal */}
      <Modal
        opened={discountOpen}
        onClose={() => setDiscountOpen(false)}
        title="Remise globale (%)"
        size="sm"
        radius="lg"
      >
        <div className="grid grid-cols-3 gap-2">
          {[0, 5, 10, 15, 20, 50].map((pct) => (
            <Button
              key={pct}
              type="button"
              variant={
                currentTicket.remisePercent === pct ? "primary" : "secondary"
              }
              onClick={() => {
                updateCurrentTicket((t) => ({ ...t, remisePercent: pct }));
                setDiscountOpen(false);
                toast(pct === 0 ? "Remise annulée" : `Remise ${pct}% appliquée`, "info");
              }}
            >
              {pct === 0 ? "Aucune" : `-${pct}%`}
            </Button>
          ))}
        </div>
      </Modal>

      {/* Line Note Modal */}
      <Modal
        opened={noteOpen}
        onClose={() => setNoteOpen(false)}
        title="Note article"
        size="sm"
        radius="lg"
      >
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_NOTE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() =>
                  setNoteDraft((prev) => (prev ? `${prev}, ${preset}` : preset))
                }
                className="rounded-md border border-[var(--border)] bg-[var(--surface-soft)] px-2.5 py-1 text-xs font-medium hover:border-[var(--accent)]"
              >
                {preset}
              </button>
            ))}
          </div>
          <Input
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="Saisir une note..."
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setNoteOpen(false)}
            >
              Annuler
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                if (selectedLineKey) {
                  updateCurrentTicket((t) => ({
                    ...t,
                    items: t.items.map((l) =>
                      l.key === selectedLineKey ? { ...l, note: noteDraft } : l
                    ),
                  }));
                }
                setNoteOpen(false);
              }}
            >
              Enregistrer
            </Button>
          </div>
        </div>
      </Modal>

      {/* Receipt Success Modal */}
      <Modal
        opened={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        title="Ticket validé"
        size="sm"
        radius="lg"
      >
        {lastCompletedTicket ? (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
              <Check className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--foreground)]">
                {lastCompletedTicket.numero_ticket}
              </p>
              <p className="tabular-nums-lining mt-1 text-2xl font-bold text-[var(--accent)]">
                {formatNumber(lastCompletedTicket.total_ttc)} MAD
              </p>
              {lastCompletedTicket.montant_rendu > 0 ? (
                <p className="mt-1 text-xs font-medium text-emerald-600">
                  Rendu monnaie : {formatNumber(lastCompletedTicket.montant_rendu)} MAD
                </p>
              ) : null}
            </div>
            <div className="flex justify-center gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  window.open(
                    `/pos/ticket/${lastCompletedTicket.id}`,
                    "_blank",
                    "width=420,height=640"
                  );
                }}
              >
                <Printer className="h-3.5 w-3.5" />
                Imprimer
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={() => setReceiptOpen(false)}
              >
                Nouveau ticket
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Existing Haloui ERP Session / Balance / Retour / Mouvement Modals */}
      <SessionOuvertureModal
        opened={ouvertureOpen}
        onClose={() => setOuvertureOpen(false)}
        branchId={selectedBranchId}
        branchName={activeBranchName}
        onSessionOpened={(session) => {
          setActiveSession(session);
          setOuvertureOpen(false);
          toast(`Session ${session.numero_session} ouverte`, "success");
        }}
      />

      {activeSession ? (
        <>
          <SessionClotureModal
            opened={clotureOpen}
            onClose={() => setClotureOpen(false)}
            session={activeSession}
            onSessionClosed={() => {
              setActiveSession(null);
              setClotureOpen(false);
              setOuvertureOpen(true);
              toast("Session clôturée (Rapport Z généré)", "info");
            }}
          />

          <MouvementCaisseModal
            opened={mouvementOpen}
            onClose={() => setMouvementOpen(false)}
            sessionId={activeSession.id}
            branchId={selectedBranchId}
            onMouvementEnregistre={(mvt) => {
              setMouvementOpen(false);
              toast(
                `${mvt.type === "entree" ? "Entrée" : "Sortie"} enregistrée (${formatNumber(mvt.montant)} MAD)`,
                "success"
              );
            }}
          />

          <RetourModal
            opened={retourOpen}
            onClose={() => setRetourOpen(false)}
            sessionId={activeSession.id}
            branchId={selectedBranchId}
          />
        </>
      ) : null}

      <BalanceModal
        opened={balanceOpen}
        onClose={() => setBalanceOpen(false)}
        products={products}
        preselectedProduct={balanceProduct}
        onAddWeighedItem={(product, weightKg) => {
          addProductToCart(product, weightKg);
          setBalanceOpen(false);
          toast(`${product.designation} (${weightKg.toFixed(3)} kg) ajouté`, "success");
        }}
      />
    </div>
  );
}

function useStateOrDefault<T>(initial: T) {
  return React.useState<T>(initial);
}
