"use client";

import { useState } from "react";
import { KpiTile } from "@/components/app-ui";
import { PageHeading } from "@/components/page-heading";
import {
  type MargeBranchItem,
  type MargeClientItem,
  type MargeFamilleItem,
  type MargeProduitItem,
  type MargeStatsGlobales,
} from "@/lib/types";
import {
  PieChart,
  TrendingUp,
  Package,
  Layers,
  Users,
  Building2,
  Calendar,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Search,
  DollarSign,
  Percent,
} from "lucide-react";

type Props = {
  initialStats: MargeStatsGlobales;
  initialProduits: MargeProduitItem[];
  initialFamilles: MargeFamilleItem[];
  initialClients: MargeClientItem[];
  initialBranches: MargeBranchItem[];
  initialEvolution: Array<{ mois: string; ca_ht: number; cout_achat: number; marge_brute: number; taux_marge: number }>;
  branches: Array<{ id: number; name: string }>;
};

export function MargeRentabiliteDashboard({
  initialStats,
  initialProduits,
  initialFamilles,
  initialClients,
  initialBranches,
  initialEvolution,
  branches,
}: Props) {
  const [stats] = useState(initialStats);
  const [produits] = useState(initialProduits);
  const [familles] = useState(initialFamilles);
  const [clients] = useState(initialClients);
  const [branchesData] = useState(initialBranches);
  const [evolution] = useState(initialEvolution);

  const [activeTab, setActiveTab] = useState<"produits" | "familles" | "clients" | "branches" | "evolution">("produits");
  const [searchProduit, setSearchProduit] = useState("");
  const [sortField, setSortField] = useState<"marge_brute" | "taux_marge" | "ca_ht">("marge_brute");

  const filteredProduits = produits
    .filter((p) => {
      if (!searchProduit.trim()) return true;
      const q = searchProduit.toLowerCase();
      return p.ref.toLowerCase().includes(q) || p.designation.toLowerCase().includes(q) || p.categorie.toLowerCase().includes(q);
    })
    .sort((a, b) => b[sortField] - a[sortField]);

  return (
    <div className="space-y-5">
      <PageHeading
        title="Analyse de Marge Brute & Rentabilité"
        description="Calcul en temps réel de la marge commerciale et du taux de marge basé sur les coûts de revient et PMP d'achat."
      />

      {/* Global KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <KpiTile
          variant="featured"
          label="Marge brute réalisée"
          value={`${stats.marge_brute_totale.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DH`}
          meta="Gain commercial net"
        />
        <KpiTile
          label="Chiffre d'affaires HT"
          value={`${stats.ca_total_ht.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DH`}
          meta="Ventes facturées & caisse"
        />
        <KpiTile
          label="Coût d'achat (PMP)"
          value={`${stats.cout_total_achat.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DH`}
          meta="Marchandises consommées"
        />
        <KpiTile
          label="Taux de marge"
          value={`${stats.taux_marge_global}%`}
          meta="Marge / Vente HT"
        />
        <KpiTile
          label="Taux de marque"
          value={`${stats.taux_marque_global}%`}
          meta="Marge / Coût d'achat"
        />
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit max-w-full">
        {[
          { key: "produits" as const, label: `Produits (${produits.length})`, icon: Package },
          { key: "familles" as const, label: `Familles (${familles.length})`, icon: Layers },
          { key: "clients" as const, label: `Clients (${clients.length})`, icon: Users },
          { key: "branches" as const, label: `Magasins (${branchesData.length})`, icon: Building2 },
          { key: "evolution" as const, label: `Mensuel (${evolution.length})`, icon: Calendar },
        ].map(({ key, label, icon: Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
                active
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1 : RENTABILITÉ PAR PRODUIT */}
      {activeTab === "produits" && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Filtrer par réf., nom, famille..."
                value={searchProduit}
                onChange={(e) => setSearchProduit(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-[12px] text-slate-900 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
              <span className="text-slate-500">Trier :</span>
              <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5">
                {[
                  { key: "marge_brute" as const, label: "Marge" },
                  { key: "taux_marge" as const, label: "Taux (%)" },
                  { key: "ca_ht" as const, label: "CA HT" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSortField(opt.key)}
                    className={`rounded px-2.5 py-1 text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                      sortField === opt.key
                        ? "bg-white text-slate-900 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredProduits.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-400">
                <Package className="h-4 w-4" />
              </div>
              <div className="text-[13.5px] font-semibold text-slate-900">
                Aucun produit à analyser
              </div>
              <p className="mt-1 max-w-sm text-[12px] text-slate-500">
                Les marges par article apparaîtront dès que des ventes facturées ou encaissées seront enregistrées.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[12px]">
                <thead className="bg-slate-50 text-[11px] font-medium text-slate-500">
                  <tr className="border-b border-slate-200">
                    <th className="whitespace-nowrap px-4 py-2.5">Article</th>
                    <th className="whitespace-nowrap px-3 py-2.5">Famille</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right">Qté</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right">CA HT</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right">Coût achat</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right">Marge brute</th>
                    <th className="whitespace-nowrap px-3 py-2.5 text-right">Taux</th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right">Niveau</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProduits.map((p) => {
                    const isHigh = p.taux_marge >= 35;
                    const isMedium = p.taux_marge >= 15 && p.taux_marge < 35;
                    return (
                      <tr key={p.produit_id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-slate-900">{p.designation}</div>
                          <div className="text-[11px] font-mono text-slate-500">{p.ref}</div>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-slate-600">
                          {p.categorie}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right text-slate-700 tabular-nums">
                          {p.quantite_vendue}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right text-slate-800 tabular-nums">
                          {p.ca_ht.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DH
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right text-slate-500 tabular-nums">
                          {p.cout_total_achat.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DH
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold text-emerald-700 tabular-nums">
                          +{p.marge_brute.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DH
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                          {p.taux_marge}%
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right text-[11.5px] font-medium">
                          {isHigh ? (
                            <span className="text-emerald-700">Forte</span>
                          ) : isMedium ? (
                            <span className="text-slate-600">Standard</span>
                          ) : (
                            <span className="text-amber-700">Faible</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 2 : PAR FAMILLE DE PRODUITS */}
      {activeTab === "familles" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {familles.map((f) => (
              <div
                key={f.famille}
                className="p-5 rounded-2xl border bg-card/60 backdrop-blur-sm space-y-3 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-center justify-between border-b pb-2">
                  <span className="font-bold text-sm">{f.famille}</span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-primary/10 text-primary">
                    {f.taux_marge}% marge
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Nombre d'articles :</span>
                    <strong className="text-foreground">{f.nb_produits}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Quantité vendue :</span>
                    <strong className="text-foreground">{f.quantite_vendue}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Chiffre d'Affaires HT :</span>
                    <strong className="text-foreground">{f.ca_ht.toLocaleString("fr-FR")} DH</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Coût d'achat total :</span>
                    <strong className="text-foreground">{f.cout_total_achat.toLocaleString("fr-FR")} DH</strong>
                  </div>
                </div>

                <div className="pt-2 border-t flex items-center justify-between">
                  <span className="text-xs font-semibold">Marge Brute Dégagée :</span>
                  <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                    +{f.marge_brute.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DH
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3 : PAR CLIENT ET CATÉGORIE TARIFAIRE */}
      {activeTab === "clients" && (
        <div className="rounded-2xl border bg-card/60 backdrop-blur-sm overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-xs font-semibold text-muted-foreground uppercase border-b">
              <tr>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Grille Tarifaire</th>
                <th className="py-3 px-4 text-right">CA Réalisé HT</th>
                <th className="py-3 px-4 text-right">Coût Marchandises</th>
                <th className="py-3 px-4 text-right">Marge Brute</th>
                <th className="py-3 px-4 text-right">Taux de Marge</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {clients.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-muted-foreground text-xs">
                    Aucune vente client enregistrée.
                  </td>
                </tr>
              ) : (
                clients.map((c) => (
                  <tr key={c.client_id} className="hover:bg-muted/30">
                    <td className="py-3 px-4 font-semibold text-xs">{c.client_nom}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-muted">
                        {c.categorie_tarifaire}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-xs">
                      {c.ca_ht.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DH
                    </td>
                    <td className="py-3 px-4 text-right text-xs text-muted-foreground">
                      {c.cout_total_achat.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DH
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-xs text-emerald-600 dark:text-emerald-400">
                      +{c.marge_brute.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DH
                    </td>
                    <td className="py-3 px-4 text-right font-extrabold text-xs">
                      {c.taux_marge}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4 : PAR BRANCHE / MAGASIN */}
      {activeTab === "branches" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {branchesData.map((b) => (
            <div key={b.branch_id} className="p-5 rounded-2xl border bg-card/60 backdrop-blur-sm space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <div className="flex items-center gap-2 font-bold text-base">
                  <Building2 className="w-5 h-5 text-primary" />
                  <span>{b.branch_nom}</span>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-500/10 text-emerald-600">
                  {b.taux_marge}% marge
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-3 rounded-xl bg-muted/40">
                  <div className="text-muted-foreground text-[11px]">Ventes HT</div>
                  <div className="font-bold text-sm mt-0.5">
                    {b.ca_ht.toLocaleString("fr-FR")} DH
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-muted/40">
                  <div className="text-muted-foreground text-[11px]">Coût PMP</div>
                  <div className="font-bold text-sm mt-0.5">
                    {b.cout_total_achat.toLocaleString("fr-FR")} DH
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600">
                  <div className="text-[11px] font-semibold">Marge Brute</div>
                  <div className="font-black text-sm mt-0.5">
                    {b.marge_brute.toLocaleString("fr-FR")} DH
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 5 : ÉVOLUTION MENSUELLE */}
      {activeTab === "evolution" && (
        <div className="rounded-2xl border bg-card/60 backdrop-blur-sm overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-xs font-semibold text-muted-foreground uppercase border-b">
              <tr>
                <th className="py-3 px-4">Mois</th>
                <th className="py-3 px-4 text-right">CA Facturé HT</th>
                <th className="py-3 px-4 text-right">Coût Achat PMP</th>
                <th className="py-3 px-4 text-right">Marge Brute</th>
                <th className="py-3 px-4 text-right">Taux de Marge (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {evolution.map((ev) => (
                <tr key={ev.mois} className="hover:bg-muted/30">
                  <td className="py-3 px-4 font-bold text-xs">{ev.mois}</td>
                  <td className="py-3 px-4 text-right font-medium text-xs">
                    {ev.ca_ht.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DH
                  </td>
                  <td className="py-3 px-4 text-right text-xs text-muted-foreground">
                    {ev.cout_achat.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DH
                  </td>
                  <td className="py-3 px-4 text-right font-black text-xs text-emerald-600 dark:text-emerald-400">
                    +{ev.marge_brute.toLocaleString("fr-FR", { minimumFractionDigits: 2 })} DH
                  </td>
                  <td className="py-3 px-4 text-right font-black text-xs">
                    {ev.taux_marge}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
