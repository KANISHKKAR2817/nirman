import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProject } from '../context/ProjectContext';
import { api } from '../services/api';
import { ConstructionZone, Equipment, Material } from '../types';
import {
  ConstructionSiteCanvas,
  SelectedObjectInfo,
} from '../components/three/ConstructionSiteCanvas';
import { Badge } from '../components/common/Badge';
import {
  Layers,
  Moon,
  Sun,
  AlertTriangle,
  CheckCircle,
  X,
  RotateCcw,
} from 'lucide-react';

const OVERLAY_OPTIONS: Array<{
  key: 'progress' | 'risk' | 'equipment' | 'materials' | 'none';
  label: string;
  activeClass: string;
}> = [
  { key: 'progress', label: 'Progress', activeClass: 'bg-emerald-600 text-white shadow-sm' },
  { key: 'risk', label: 'Risk & Hazards', activeClass: 'bg-amber-600 text-white shadow-sm' },
  { key: 'equipment', label: 'Machinery', activeClass: 'bg-sky-600 text-white shadow-sm' },
  { key: 'materials', label: 'Material Yards', activeClass: 'bg-violet-600 text-white shadow-sm' },
  { key: 'none', label: 'Realistic BIM', activeClass: 'bg-slate-700 text-white shadow-sm' },
];

export const DigitalTwinPage: React.FC = () => {
  const navigate = useNavigate();
  const { currentProject } = useProject();
  const [zones, setZones] = useState<ConstructionZone[]>([]);
  const [equipmentList, setEquipmentList] = useState<Equipment[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [activeOverlay, setActiveOverlay] = useState<
    'progress' | 'risk' | 'equipment' | 'workers' | 'materials' | 'none'
  >('progress');
  const [selectedObject, setSelectedObject] = useState<SelectedObjectInfo | null>(null);
  const [isolatedFloor, setIsolatedFloor] = useState<number | null>(null);
  const [isNightMode, setIsNightMode] = useState<boolean>(false);
  const [simulatedDelayActive, setSimulatedDelayActive] = useState<boolean>(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [zData, eqData, matData] = await Promise.all([
          api.getZones(currentProject?.id || 1),
          api.getEquipment(currentProject?.id || 1),
          api.getMaterials(),
        ]);
        if (zData) setZones(zData);
        if (eqData) setEquipmentList(eqData);
        if (matData) setMaterials(matData);
      } catch (err) {
        console.warn('Backend loading fallback for 3D twin entities:', err);
      }
    };

    fetchData();
  }, [currentProject?.id]);

  const toggleSimulateFloor7Delay = () => {
    const nextState = !simulatedDelayActive;
    setSimulatedDelayActive(nextState);
    setZones((prev) =>
      prev.map((z) => {
        if (z.floorLevel === 7) {
          return {
            ...z,
            riskLevel: nextState ? 'CRITICAL' : 'MODERATE',
            status: nextState ? 'BLOCKED' : 'IN_PROGRESS',
          };
        }
        return z;
      })
    );
    if (selectedObject && (selectedObject.id === 7 || selectedObject.name.includes('Floor 7'))) {
      setSelectedObject({
        ...selectedObject,
        riskLevel: nextState ? 'CRITICAL' : 'MODERATE',
        status: nextState ? 'BLOCKED' : 'IN_PROGRESS',
      });
    }
  };

  return (
    <div className="h-[calc(100vh-6.25rem)] flex flex-col rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 relative shadow-2xl">
      {/* Top Floating HUD Bar */}
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 bg-slate-900/88 backdrop-blur-md p-1.5 rounded-xl border border-slate-700/70 shadow-xl">
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-950/80 rounded-lg text-[11px] font-bold text-slate-200 border border-slate-800">
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">BIM Layer</span>
          </div>

          {OVERLAY_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              onClick={() => setActiveOverlay(opt.key)}
              className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
                activeOverlay === opt.key
                  ? opt.activeClass
                  : 'text-slate-300 hover:bg-slate-800/80'
              }`}
            >
              {opt.label}
            </button>
          ))}

          <div className="h-4 w-px bg-slate-700 mx-0.5 hidden sm:block" />

          <select
            value={isolatedFloor ?? ''}
            onChange={(e) =>
              setIsolatedFloor(e.target.value === '' ? null : Number(e.target.value))
            }
            aria-label="Isolate building floor"
            className="bg-slate-950/90 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1 focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value="">All 14 Floors</option>
            {Array.from({ length: 14 }, (_, i) => 14 - i).map((lvl) => (
              <option key={lvl} value={lvl}>
                Floor Level {lvl}
              </option>
            ))}
          </select>

          {isolatedFloor !== null && (
            <button
              onClick={() => setIsolatedFloor(null)}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white border border-slate-700"
              title="Reset floor isolation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={() => setIsNightMode(!isNightMode)}
            className={`p-1.5 rounded-lg border transition-all ${
              isNightMode
                ? 'bg-blue-950 text-blue-300 border-blue-700'
                : 'bg-slate-800 text-amber-300 border-slate-700'
            }`}
            title={isNightMode ? 'Switch to Daylight Site View' : 'Toggle Night Shift Floodlights'}
          >
            {isNightMode ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Bottom-Left Stress Test Trigger */}
      <div className="absolute bottom-3 left-3 z-20 bg-slate-900/90 backdrop-blur-md p-3 rounded-xl border border-slate-700/75 shadow-2xl flex items-center gap-3">
        <div className="text-xs">
          <span className="font-bold text-white block">3D Stress Simulation</span>
          <span className="text-[11px] text-slate-400">
            Click any floor, crane, or yard to inspect
          </span>
        </div>
        <button
          onClick={toggleSimulateFloor7Delay}
          className={`px-3 py-1.5 text-xs font-bold rounded-lg border flex items-center gap-1.5 transition-all ${
            simulatedDelayActive
              ? 'bg-red-500/20 text-red-200 border-red-500/60 hover:bg-red-500/30'
              : 'bg-amber-500/20 text-amber-200 border-amber-500/50 hover:bg-amber-500/30'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          {simulatedDelayActive ? 'Reset Level 7 Delay' : 'Inject Level 7 Delay'}
        </button>
      </div>

      {/* Bottom-Right Overlay Legend */}
      {!selectedObject && (
        <div className="hidden md:flex absolute bottom-3 right-3 z-20 bg-slate-900/88 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-slate-700/75 shadow-xl items-center gap-3 text-[11px] text-slate-300">
          {activeOverlay === 'progress' && (
            <>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> ≥90% Done</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-blue-500" /> Active</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> Early</span>
            </>
          )}
          {activeOverlay === 'risk' && (
            <>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-red-500" /> Critical</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-orange-500" /> High</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-yellow-500" /> Moderate</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Low</span>
            </>
          )}
          {activeOverlay !== 'progress' && activeOverlay !== 'risk' && (
            <span className="font-mono text-slate-400">Drag to orbit • Scroll to zoom</span>
          )}
        </div>
      )}

      {/* 3D WebGL Canvas Site */}
      <div className="flex-1 w-full h-full">
        <ConstructionSiteCanvas
          zones={zones}
          equipmentList={equipmentList}
          materials={materials}
          activeOverlay={activeOverlay}
          selectedObjectId={selectedObject?.id}
          onSelectObject={(obj) => setSelectedObject(obj)}
          isolatedFloor={isolatedFloor}
          isNightMode={isNightMode}
        />
      </div>

      {/* Right Object Inspector Side Drawer */}
      {selectedObject && (
        <div className="absolute top-16 sm:top-4 right-3 bottom-3 w-80 sm:w-84 max-w-[calc(100vw-1.5rem)] z-30 bg-slate-900/95 backdrop-blur-md border border-slate-700/85 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fade-in">
          <div className="p-4 border-b border-slate-800 bg-slate-950/60 flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-slate-800 text-emerald-400 border border-slate-700">
                  {selectedObject.code}
                </span>
                {selectedObject.riskLevel && (
                  <Badge
                    variant={
                      selectedObject.riskLevel === 'CRITICAL'
                        ? 'danger'
                        : selectedObject.riskLevel === 'HIGH'
                        ? 'warning'
                        : 'success'
                    }
                    size="sm"
                  >
                    {selectedObject.riskLevel} RISK
                  </Badge>
                )}
              </div>
              <h3 className="font-display font-bold text-sm text-white mt-1.5">
                {selectedObject.name}
              </h3>
            </div>
            <button
              onClick={() => setSelectedObject(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="Close inspector"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 flex-1 overflow-y-auto space-y-4 text-xs">
            {selectedObject.progressPercentage !== undefined && (
              <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400">Structural Completion</span>
                  <span className="font-mono font-bold text-emerald-400 tabular-nums">
                    {selectedObject.progressPercentage}%
                  </span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                    style={{ width: `${selectedObject.progressPercentage}%` }}
                  />
                </div>
              </div>
            )}

            <div className="rounded-xl bg-slate-950/40 border border-slate-800 divide-y divide-slate-800/60">
              <div className="p-2.5 flex justify-between">
                <span className="text-slate-400">Operational Status</span>
                <span className="font-semibold text-slate-200 uppercase">{selectedObject.status}</span>
              </div>
              {selectedObject.details &&
                Object.entries(selectedObject.details).map(([key, value]) => (
                  <div key={key} className="p-2.5 flex justify-between gap-2">
                    <span className="text-slate-400 shrink-0">{key}</span>
                    <span className="font-medium text-slate-200 text-right">{String(value)}</span>
                  </div>
                ))}
            </div>

            <div className="pt-1 space-y-2">
              <button
                onClick={() => navigate('/tasks')}
                className="w-full btn-secondary text-xs"
              >
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                View Connected Work Packages
              </button>
              <button
                onClick={toggleSimulateFloor7Delay}
                className="w-full btn-outline-danger text-xs"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                {simulatedDelayActive ? 'Reset Simulated Obstruction' : 'Flag Critical Path Blocker'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
