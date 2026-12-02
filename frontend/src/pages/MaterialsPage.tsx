import React, { useState, useEffect, useMemo } from 'react';
import { useProject } from '../context/ProjectContext';
import { api } from '../services/api';
import { Material, InventoryTransaction } from '../types';
import { Badge } from '../components/common/Badge';
import { Modal } from '../components/common/Modal';
import {
  Package,
  Plus,
  Search,
  MinusCircle,
  PlusCircle,
  AlertTriangle,
  History,
  Box,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';

const INITIAL_MATERIALS: Material[] = [
  {
    id: 1,
    materialCode: 'MAT-CEM-01',
    code: 'MAT-CEM-01',
    name: 'UltraTech OPC 53 Grade Cement',
    category: 'BINDER',
    unit: 'BAGS',
    availableQuantity: 420,
    reservedQuantity: 350,
    reorderThreshold: 500,
    unitPrice: 385,
    supplierName: 'UltraTech Cement Distributors',
    storageZoneName: 'Zone 6 Material Staging Yard',
    isLowStock: true,
  },
  {
    id: 2,
    materialCode: 'MAT-STL-01',
    code: 'MAT-STL-01',
    name: 'Tata Tiscon 550D TMT Rebar (16mm & 20mm)',
    category: 'STEEL',
    unit: 'METRIC_TONS',
    availableQuantity: 18.5,
    reservedQuantity: 16,
    reorderThreshold: 25,
    unitPrice: 68500,
    supplierName: 'Tata Steel Infra Direct',
    storageZoneName: 'Zone 6 Material Staging Yard',
    isLowStock: true,
  },
  {
    id: 3,
    materialCode: 'MAT-SND-01',
    code: 'MAT-SND-01',
    name: 'Washed M-Sand (Manufactured Sand)',
    category: 'AGGREGATE',
    unit: 'CUBIC_METERS',
    availableQuantity: 140,
    reservedQuantity: 60,
    reorderThreshold: 100,
    unitPrice: 1850,
    supplierName: 'Karnataka Stone Aggregates',
    storageZoneName: 'Zone 6 Material Staging Yard',
    isLowStock: false,
  },
  {
    id: 4,
    materialCode: 'MAT-AGG-01',
    code: 'MAT-AGG-01',
    name: 'Crushed Blue Granite Aggregate (20mm)',
    category: 'AGGREGATE',
    unit: 'CUBIC_METERS',
    availableQuantity: 210,
    reservedQuantity: 80,
    reorderThreshold: 120,
    unitPrice: 2100,
    supplierName: 'Karnataka Stone Aggregates',
    storageZoneName: 'Zone 6 Material Staging Yard',
    isLowStock: false,
  },
  {
    id: 5,
    materialCode: 'MAT-AAC-01',
    code: 'MAT-AAC-01',
    name: 'Birla Aerocon AAC Blocks (600x200x150mm)',
    category: 'MASONRY',
    unit: 'PIECES',
    availableQuantity: 2800,
    reservedQuantity: 1200,
    reorderThreshold: 1500,
    unitPrice: 72,
    supplierName: 'Birla Nuvo Building Solutions',
    storageZoneName: 'Zone 6 Material Staging Yard',
    isLowStock: false,
  },
  {
    id: 6,
    materialCode: 'MAT-RMC-01',
    code: 'MAT-RMC-01',
    name: 'Ready-Mix Concrete M35 Design Mix',
    category: 'CONCRETE',
    unit: 'CUBIC_METERS',
    availableQuantity: 45,
    reservedQuantity: 40,
    reorderThreshold: 60,
    unitPrice: 4800,
    supplierName: 'RDC Concrete India Ltd',
    storageZoneName: 'Zone 6 Material Staging Yard',
    isLowStock: true,
  },
  {
    id: 7,
    materialCode: 'MAT-CON-01',
    code: 'MAT-CON-01',
    name: 'PolyCab 25mm FRLS Electrical PVC Conduits',
    category: 'ELECTRICAL',
    unit: 'METERS',
    availableQuantity: 1450,
    reservedQuantity: 600,
    reorderThreshold: 800,
    unitPrice: 48,
    supplierName: 'Polycab Wires Ltd',
    storageZoneName: 'Zone 6 Material Staging Yard',
    isLowStock: false,
  },
  {
    id: 8,
    materialCode: 'MAT-PIP-01',
    code: 'MAT-PIP-01',
    name: 'Astral CPVC Pro SDR 11 Plumbing Pipes',
    category: 'PLUMBING',
    unit: 'METERS',
    availableQuantity: 620,
    reservedQuantity: 250,
    reorderThreshold: 400,
    unitPrice: 165,
    supplierName: 'Astral Poly Technik Ltd',
    storageZoneName: 'Zone 6 Material Staging Yard',
    isLowStock: false,
  },
  {
    id: 9,
    materialCode: 'MAT-WPR-01',
    code: 'MAT-WPR-01',
    name: 'Dr. Fixit 2K Polymer Waterproofing Slurry',
    category: 'CHEMICALS',
    unit: 'KG',
    availableQuantity: 850,
    reservedQuantity: 300,
    reorderThreshold: 400,
    unitPrice: 240,
    supplierName: 'Pidilite Industries',
    storageZoneName: 'Zone 6 Material Staging Yard',
    isLowStock: false,
  },
  {
    id: 10,
    materialCode: 'MAT-PLY-01',
    code: 'MAT-PLY-01',
    name: 'Film Faced Shuttering Plywood 12mm',
    category: 'FORMWORK',
    unit: 'SHEETS',
    availableQuantity: 340,
    reservedQuantity: 280,
    reorderThreshold: 200,
    unitPrice: 1850,
    supplierName: 'Kitply Industries',
    storageZoneName: 'Zone 6 Material Staging Yard',
    isLowStock: false,
  },
];

const INITIAL_TRANSACTIONS: InventoryTransaction[] = [
  {
    id: 1,
    materialId: 1,
    materialName: 'UltraTech OPC 53 Grade Cement',
    transactionType: 'CONSUMED',
    quantity: 580,
    unit: 'BAGS',
    notes: 'Floor 3 slab casting consumption',
    createdBy: 'eng_patel',
    createdAt: '2026-10-12 01:20',
  },
  {
    id: 2,
    materialId: 2,
    materialName: 'Tata Tiscon 550D TMT Rebar',
    transactionType: 'CONSUMED',
    quantity: 26.5,
    unit: 'METRIC_TONS',
    notes: 'Floor 3 slab and column rebar mesh',
    createdBy: 'eng_patel',
    createdAt: '2026-10-11 17:45',
  },
  {
    id: 3,
    materialId: 5,
    materialName: 'Birla Aerocon AAC Blocks',
    transactionType: 'RECEIVED',
    quantity: 5000,
    unit: 'PIECES',
    notes: 'Palletized AAC shipment received at Bay-North',
    createdBy: 'admin',
    createdAt: '2026-10-10 11:15',
  },
];

export const MaterialsPage: React.FC = () => {
  const { currentProject, triggerRefresh } = useProject();
  const [materials, setMaterials] = useState<Material[]>(INITIAL_MATERIALS);
  const [transactions, setTransactions] = useState<InventoryTransaction[]>(INITIAL_TRANSACTIONS);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'LOW'>('ALL');

  // Modals for Transactions & Creation
  const [selectedMaterial, setSelectedMaterial] = useState<Material | null>(null);
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [isAddMaterialModalOpen, setIsAddMaterialModalOpen] = useState(false);
  const [transactionType, setTransactionType] = useState<'RECEIVED' | 'CONSUMED'>('CONSUMED');
  const [quantity, setQuantity] = useState<number>(10);
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [newMaterial, setNewMaterial] = useState({
    materialCode: '',
    name: '',
    category: 'BINDER',
    unit: 'BAGS',
    availableQuantity: 500,
    reservedQuantity: 0,
    reorderThreshold: 200,
    unitPrice: 380,
    supplierName: 'UltraTech Cement Distributors',
    storageZoneName: 'Bay-North Yard',
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [mList, txList] = await Promise.all([
          api.getMaterials(),
          api.getInventoryTransactions(),
        ]);
        if (mList && mList.length > 0) setMaterials(mList);
        if (txList && txList.length > 0) setTransactions(txList);
      } catch (err) {
        console.warn('Fallback loading materials:', err);
      }
    };
    fetchData();
  }, [currentProject?.id]);

  const handleOpenTransaction = (mat: Material, type: 'RECEIVED' | 'CONSUMED') => {
    setSelectedMaterial(mat);
    setTransactionType(type);
    setQuantity(type === 'CONSUMED' ? 10 : 50);
    setNotes(
      type === 'CONSUMED'
        ? 'Batch pour for Level 7 column & slab reinforcement'
        : 'Inbound trailer delivery PO-2026-88'
    );
    setErrorMessage('');
    setIsStockModalOpen(true);
  };

  const handleExecuteTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMaterial) return;

    const unreserved = Math.max(
      0,
      selectedMaterial.availableQuantity - (selectedMaterial.reservedQuantity || 0)
    );
    if (transactionType === 'CONSUMED' && quantity > unreserved) {
      setErrorMessage(
        `Cannot consume ${quantity} ${selectedMaterial.unit}. Only ${unreserved} ${selectedMaterial.unit} unreserved in stock.`
      );
      return;
    }

    try {
      const updatedMat =
        transactionType === 'CONSUMED'
          ? await api.consumeMaterial(selectedMaterial.id, { quantity, notes })
          : await api.receiveMaterial(selectedMaterial.id, {
              quantity,
              unitPrice: selectedMaterial.unitPrice,
              notes,
            });

      setMaterials((prev) =>
        prev.map((m) => (m.id === selectedMaterial.id ? { ...m, ...updatedMat } : m))
      );

      try {
        const txList = await api.getInventoryTransactions();
        if (txList && txList.length > 0) setTransactions(txList);
      } catch {
        // append locally if needed
      }
      setIsStockModalOpen(false);
      triggerRefresh();
    } catch {
      const delta = transactionType === 'RECEIVED' ? quantity : -quantity;
      setMaterials((prev) =>
        prev.map((m) =>
          m.id === selectedMaterial.id
            ? { ...m, availableQuantity: Math.max(0, m.availableQuantity + delta) }
            : m
        )
      );
      setTransactions((prev) => [
        {
          id: Date.now(),
          materialId: selectedMaterial.id,
          materialName: selectedMaterial.name,
          transactionType,
          quantity,
          unit: selectedMaterial.unit,
          notes,
          createdBy: 'Site Storekeeper',
          createdAt: new Date().toLocaleString(),
        },
        ...prev,
      ]);
      setIsStockModalOpen(false);
    }
  };

  const handleCreateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const created = await api.createMaterial({
        ...newMaterial,
        storageZoneId: 6,
      });
      setMaterials((prev) => [...prev, created]);
      setIsAddMaterialModalOpen(false);
      triggerRefresh();
    } catch {
      const fallback: Material = {
        id: Date.now(),
        materialCode: newMaterial.materialCode.toUpperCase(),
        code: newMaterial.materialCode.toUpperCase(),
        name: newMaterial.name,
        category: newMaterial.category,
        unit: newMaterial.unit,
        availableQuantity: newMaterial.availableQuantity,
        reservedQuantity: newMaterial.reservedQuantity,
        reorderThreshold: newMaterial.reorderThreshold,
        unitPrice: newMaterial.unitPrice,
        supplierName: newMaterial.supplierName,
        storageZoneName: newMaterial.storageZoneName,
        isLowStock: newMaterial.availableQuantity < newMaterial.reorderThreshold,
      };
      setMaterials((prev) => [...prev, fallback]);
      setIsAddMaterialModalOpen(false);
    }
  };

  const uniqueCategories = useMemo(() => {
    const set = new Set(materials.map((m) => m.category).filter(Boolean));
    return Array.from(set).sort();
  }, [materials]);

  const isMaterialLow = (mat: Material) =>
    mat.isLowStock ?? mat.availableQuantity < mat.reorderThreshold;

  const filtered = useMemo(() => {
    return materials.filter((m) => {
      const codeText = m.materialCode || m.code || '';
      const zoneText = m.storageZoneName || m.storageZone || '';
      const supplierText = m.supplierName || m.supplier || '';
      const q = search.toLowerCase();
      const matchesSearch =
        m.name.toLowerCase().includes(q) ||
        codeText.toLowerCase().includes(q) ||
        zoneText.toLowerCase().includes(q) ||
        supplierText.toLowerCase().includes(q);
      const matchesCategory = categoryFilter === 'ALL' || m.category === categoryFilter;
      const matchesStock = stockFilter === 'ALL' || isMaterialLow(m);
      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [materials, search, categoryFilter, stockFilter]);

  const totalInventoryValuation = materials.reduce(
    (acc, m) => acc + (m.stockValuation ?? m.availableQuantity * m.unitPrice),
    0
  );
  const lowStockCount = materials.filter(isMaterialLow).length;

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Header */}
      <div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4"
        style={{ borderColor: 'var(--border-subtle)' }}
      >
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight font-display flex items-center gap-2.5">
            <Package className="w-6 h-6 text-emerald-500" />
            Materials Stock & Supply Chain Audit
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Rebar, cement, aggregates, consumption governance, anti-loss audit trails, and reorder alerts.
          </p>
        </div>

        <button onClick={() => setIsAddMaterialModalOpen(true)} className="btn-primary">
          <Plus className="w-4 h-4" />
          Add Material SKU
        </button>
      </div>

      {/* Stock Health & Valuation Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="panel-card p-4">
          <div className="text-[11px] uppercase font-semibold text-slate-400">Stock Valuation</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums mt-1">
            ₹{(totalInventoryValuation / 100000).toFixed(2)} L
          </div>
          <div className="text-[11px] text-emerald-500 mt-0.5">Current site inventory</div>
        </div>
        <div className="panel-card p-4">
          <div className="text-[11px] uppercase font-semibold text-slate-400">Tracked SKUs</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums mt-1 text-blue-500">
            {materials.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Mapped to site staging yards</div>
        </div>
        <div
          onClick={() => setStockFilter(stockFilter === 'LOW' ? 'ALL' : 'LOW')}
          className={`panel-card p-4 cursor-pointer transition-all ${
            lowStockCount > 0 ? 'border-amber-500/40 bg-amber-500/[0.04]' : ''
          }`}
        >
          <div className="text-[11px] uppercase font-semibold text-slate-400">Low Stock Hazards</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums mt-1 text-amber-500">
            {lowStockCount}
          </div>
          <div className="text-[11px] text-amber-500 mt-0.5">
            {stockFilter === 'LOW' ? 'Showing low stock only' : 'Click to filter low stock'}
          </div>
        </div>
        <div className="panel-card p-4">
          <div className="text-[11px] uppercase font-semibold text-slate-400">Stock Movements</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums mt-1 text-violet-500">
            {transactions.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Immutable ledger entries</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by material code, name, supplier, or storage bay..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-9"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="select-field sm:w-48"
        >
          <option value="ALL">All Commodities ({materials.length})</option>
          {uniqueCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setStockFilter(stockFilter === 'LOW' ? 'ALL' : 'LOW')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
            stockFilter === 'LOW'
              ? 'bg-red-500/15 text-red-500 border-red-500/40'
              : 'btn-secondary'
          }`}
        >
          Low Stock Only ({lowStockCount})
        </button>
      </div>

      {/* Materials Inventory Table */}
      <div className="panel-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <div className="text-sm font-bold">No materials match your filters</div>
            <p className="text-xs text-slate-400">
              Clear your search or reset category/stock filters to view site commodities.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead
                className="border-b text-slate-400 font-semibold uppercase tracking-wider text-[10px]"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-muted)',
                }}
              >
                <tr>
                  <th className="p-3.5">Code & Material</th>
                  <th className="p-3.5">Category & Bay</th>
                  <th className="p-3.5">Unit Price</th>
                  <th className="p-3.5">Available</th>
                  <th className="p-3.5">Reserved</th>
                  <th className="p-3.5">Reorder Point</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Stock Movement</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {filtered.map((mat) => {
                  const isLow = isMaterialLow(mat);
                  const codeLabel = mat.materialCode || mat.code;
                  const supplierLabel = mat.supplierName || mat.supplier || 'Verified Vendor';
                  const zoneLabel = mat.storageZoneName || mat.storageZone || 'Site Staging Yard';
                  return (
                    <tr key={mat.id} className="hover:bg-slate-500/5 transition-colors">
                      <td className="p-3.5">
                        <div className="font-mono font-bold text-emerald-500">{codeLabel}</div>
                        <div className="font-semibold mt-0.5">{mat.name}</div>
                        <div className="text-[10px] text-slate-400">{supplierLabel}</div>
                      </td>
                      <td className="p-3.5">
                        <Badge variant="neutral" size="sm">
                          {mat.category}
                        </Badge>
                        <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-1">
                          <Box className="w-3 h-3 text-blue-500 shrink-0" />
                          <span className="truncate max-w-[160px]">{zoneLabel}</span>
                        </div>
                      </td>
                      <td className="p-3.5 font-mono font-bold tabular-nums">
                        ₹{mat.unitPrice.toLocaleString()}
                        <span className="text-slate-400 font-normal">/{mat.unit}</span>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`font-mono text-sm font-bold tabular-nums ${
                            isLow ? 'text-red-500' : 'text-emerald-500'
                          }`}
                        >
                          {mat.availableQuantity} {mat.unit}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono text-slate-400 tabular-nums">
                        {mat.reservedQuantity} {mat.unit}
                      </td>
                      <td className="p-3.5 font-mono text-slate-400 tabular-nums">
                        {mat.reorderThreshold} {mat.unit}
                      </td>
                      <td className="p-3.5">
                        <Badge variant={isLow ? 'danger' : 'success'}>
                          {isLow ? 'LOW STOCK' : 'HEALTHY'}
                        </Badge>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenTransaction(mat, 'CONSUMED')}
                            className="btn-secondary py-1 px-2.5 text-[11px]"
                          >
                            <MinusCircle className="w-3.5 h-3.5 text-red-500" /> Consume
                          </button>
                          <button
                            onClick={() => handleOpenTransaction(mat, 'RECEIVED')}
                            className="btn-secondary py-1 px-2.5 text-[11px]"
                          >
                            <PlusCircle className="w-3.5 h-3.5 text-emerald-500" /> Receive
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Stock Transaction Audit Ledger Feed */}
      <div className="panel-card p-5 space-y-4">
        <div
          className="flex items-center justify-between border-b pb-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-emerald-500" />
            <h3 className="font-display font-bold text-sm">Immutable Stock Movement Audit Trail</h3>
          </div>
          <span className="text-xs font-mono text-slate-400">
            {transactions.length} recorded operations
          </span>
        </div>

        <div className="space-y-2.5 max-h-72 overflow-y-auto">
          {transactions.map((tx) => {
            const actor = tx.createdBy || tx.performedBy || 'Site Storekeeper';
            const timeText = tx.createdAt || tx.timestamp || 'Recent';
            return (
              <div
                key={tx.id}
                className="p-3 rounded-xl border flex items-center justify-between gap-3 text-xs"
                style={{
                  backgroundColor: 'var(--bg-muted)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`p-1.5 rounded-lg border shrink-0 ${
                      tx.transactionType === 'RECEIVED'
                        ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-500'
                        : tx.transactionType === 'RESERVED'
                        ? 'bg-amber-500/12 border-amber-500/30 text-amber-500'
                        : 'bg-red-500/12 border-red-500/30 text-red-500'
                    }`}
                  >
                    {tx.transactionType === 'RECEIVED' ? (
                      <ArrowDownRight className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold truncate">
                      {tx.materialName} — {tx.transactionType === 'RECEIVED' ? '+' : '-'}
                      {tx.quantity} {tx.unit || ''}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 truncate">{tx.notes}</div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-slate-400 text-[10px]">{timeText}</div>
                  <div className="font-mono text-[10px] text-slate-400">By {actor}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal: Consume or Receive Stock */}
      <Modal
        isOpen={isStockModalOpen}
        onClose={() => setIsStockModalOpen(false)}
        title={
          transactionType === 'CONSUMED'
            ? `Log Consumption: ${selectedMaterial?.name}`
            : `Receive Inbound Stock: ${selectedMaterial?.name}`
        }
        maxWidth="md"
      >
        <form onSubmit={handleExecuteTransaction} className="space-y-4 text-xs">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div
            className="p-3 rounded-xl border flex justify-between"
            style={{
              backgroundColor: 'var(--bg-muted)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <span className="text-slate-400">Available Unreserved Stock:</span>
            <span className="font-mono font-bold text-emerald-500 tabular-nums">
              {selectedMaterial
                ? selectedMaterial.availableQuantity - (selectedMaterial.reservedQuantity || 0)
                : 0}{' '}
              {selectedMaterial?.unit}
            </span>
          </div>

          <div>
            <label className="font-semibold text-slate-400 block mb-1">
              Quantity to {transactionType === 'CONSUMED' ? 'Deduct' : 'Add'} ({selectedMaterial?.unit}) *
            </label>
            <input
              required
              type="number"
              min="1"
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              className="input-field font-mono"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-400 block mb-1">
              Work Package / Consumption Justification *
            </label>
            <textarea
              required
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input-field"
            />
          </div>

          <div
            className="pt-4 border-t flex justify-end gap-2"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={() => setIsStockModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={transactionType === 'CONSUMED' ? 'btn-outline-danger' : 'btn-primary'}
            >
              Confirm {transactionType}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Add Material SKU */}
      <Modal
        isOpen={isAddMaterialModalOpen}
        onClose={() => setIsAddMaterialModalOpen(false)}
        title="Add Material Inventory SKU"
        maxWidth="md"
      >
        <form onSubmit={handleCreateMaterial} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Commodity Code *
              </label>
              <input
                required
                type="text"
                placeholder="e.g. MAT-AGG-04"
                value={newMaterial.materialCode}
                onChange={(e) => setNewMaterial({ ...newMaterial, materialCode: e.target.value })}
                className="input-field uppercase font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Material Description *
              </label>
              <input
                required
                type="text"
                placeholder="e.g. 20mm Crushed Blue Granite"
                value={newMaterial.name}
                onChange={(e) => setNewMaterial({ ...newMaterial, name: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">Unit</label>
              <input
                type="text"
                value={newMaterial.unit}
                onChange={(e) => setNewMaterial({ ...newMaterial, unit: e.target.value })}
                className="input-field uppercase font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Initial Stock
              </label>
              <input
                type="number"
                value={newMaterial.availableQuantity}
                onChange={(e) =>
                  setNewMaterial({ ...newMaterial, availableQuantity: Number(e.target.value) })
                }
                className="input-field font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Unit Price (₹)
              </label>
              <input
                type="number"
                value={newMaterial.unitPrice}
                onChange={(e) =>
                  setNewMaterial({ ...newMaterial, unitPrice: Number(e.target.value) })
                }
                className="input-field font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Reorder Threshold
              </label>
              <input
                type="number"
                value={newMaterial.reorderThreshold}
                onChange={(e) =>
                  setNewMaterial({ ...newMaterial, reorderThreshold: Number(e.target.value) })
                }
                className="input-field font-mono"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                Storage Yard Bay
              </label>
              <input
                type="text"
                value={newMaterial.storageZoneName}
                onChange={(e) =>
                  setNewMaterial({ ...newMaterial, storageZoneName: e.target.value })
                }
                className="input-field"
              />
            </div>
          </div>

          <div
            className="pt-4 border-t flex justify-end gap-2"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <button
              type="button"
              onClick={() => setIsAddMaterialModalOpen(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Register Material
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
