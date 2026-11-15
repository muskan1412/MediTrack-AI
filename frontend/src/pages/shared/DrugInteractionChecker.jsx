import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Search,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Sparkles,
  ArrowRight,
  Info,
  X,
  Plus,
  RefreshCw,
  Clock,
  History,
  Trash2,
  Stethoscope,
  BookOpen,
  Calendar,
  AlertCircle,
  FileCheck,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import api from '../../api/axios';
import Badge from '../../components/common/Badge';
import ConfirmModal from '../../components/common/ConfirmModal';
import { useToast } from '../../context/ToastContext';

export default function DrugInteractionChecker() {
  const toast = useToast();
  const [catalogMedicines, setCatalogMedicines] = useState([]);
  const [selectedMeds, setSelectedMeds] = useState(['Coumadin 5', 'Bayer Safety Aspirin']);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  // Clear confirm modal state
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  // Results & States
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // History State
  const [activeTab, setActiveTab] = useState('checker'); // 'checker' | 'history'
  const [searchHistory, setSearchHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    fetchFormularyMedicines();
    fetchInteractionHistory();
  }, []);

  const fetchFormularyMedicines = async () => {
    try {
      const res = await api.get('/medicines');
      if (res.data.success && res.data.medicines) {
        setCatalogMedicines(res.data.medicines);
      }
    } catch (e) {
      console.warn('Failed to load medicines catalog:', e);
    }
  };

  const fetchInteractionHistory = async () => {
    try {
      setHistoryLoading(true);
      const res = await api.get('/ai/interaction-history');
      if (res.data.success && res.data.history) {
        setSearchHistory(res.data.history);
      }
    } catch (e) {
      console.warn('Failed to load interaction history:', e);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Search autocomplete filter
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    const q = searchQuery.toLowerCase().trim();
    const filtered = catalogMedicines.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.genericName && m.genericName.toLowerCase().includes(q))
    );

    setSearchResults(filtered);
    setShowDropdown(true);
  }, [searchQuery, catalogMedicines]);

  const handleAddMedicine = (medName) => {
    const trimmed = medName.trim();
    if (!trimmed) return;
    if (selectedMeds.some((m) => m.toLowerCase() === trimmed.toLowerCase())) {
      setError(`"${trimmed}" is already added to the evaluation list.`);
      return;
    }

    setSelectedMeds([...selectedMeds, trimmed]);
    setSearchQuery('');
    setShowDropdown(false);
    setError('');
  };

  const handleRemoveMedicine = (name) => {
    setSelectedMeds(selectedMeds.filter((m) => m !== name));
    setError('');
  };

  const handleClearSelected = () => {
    setSelectedMeds([]);
    setResult(null);
    setError('');
  };

  const handleCheckInteractions = async () => {
    if (selectedMeds.length < 2) {
      setError('Please select at least 2 medications to evaluate interaction risks.');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await api.post('/ai/check-interactions', { medicines: selectedMeds });
      if (res.data.success) {
        setResult(res.data);
        fetchInteractionHistory(); // Refresh history
      } else {
        setError(res.data.message || 'Interaction check failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to complete drug interaction evaluation.');
    } finally {
      setLoading(false);
    }
  };

  const handleReRunFromHistory = (meds) => {
    setSelectedMeds(meds);
    setActiveTab('checker');
    setError('');
  };

  const handleDeleteHistoryItem = async (id) => {
    try {
      await api.delete(`/ai/interaction-history/${id}`);
      setSearchHistory(searchHistory.filter((h) => h.id !== id));
      toast.success('Interaction check removed from history');
    } catch (e) {
      toast.error('Failed to delete history record');
    }
  };

  const handleClearAllHistory = () => {
    setClearConfirmOpen(true);
  };

  const executeClearAllHistory = async () => {
    try {
      await api.delete('/ai/interaction-history/all');
      setSearchHistory([]);
      setClearConfirmOpen(false);
      toast.success('Interaction search history cleared');
    } catch (e) {
      toast.error('Failed to clear history');
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-navy-950 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-teal-600" />
            <span>Clinical Drug Interaction Checker</span>
          </h1>
          <p className="text-xs text-slate-500">
            Cross-examine multiple concurrent medications against verified clinical compendia to prevent adverse synergistic toxicity
          </p>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs">
          <button
            onClick={() => setActiveTab('checker')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'checker'
                ? 'bg-white text-navy-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
            <span>Interaction Matrix</span>
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'history'
                ? 'bg-white text-navy-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <History className="w-3.5 h-3.5 text-slate-500" />
            <span>Search History</span>
            {searchHistory.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-700 text-[10px]">
                {searchHistory.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Verified Data Policy Banner */}
      <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-950 text-xs flex items-start gap-2.5">
        <Info className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong>Verified Pharmacology Reference Policy:</strong> Interplay warnings and severity classifications are retrieved strictly from verified clinical compendia (National Library of Medicine / DailyMed / BNF). MEDTRACK AI does not fabricate speculative interactions.
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError('')} className="text-rose-400 hover:text-rose-600 font-bold">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {activeTab === 'checker' ? (
        <>
          {/* Drug Selection Workspace */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-navy-950 text-sm">Step 1: Select Prescription or OTC Medications</h3>
                <p className="text-xs text-slate-400">Search formulary by brand or generic name (minimum 2 required)</p>
              </div>

              {selectedMeds.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearSelected}
                  className="text-xs text-rose-600 hover:text-rose-800 font-semibold"
                >
                  Clear Selection
                </button>
              )}
            </div>

            {/* Medicine Search Bar with Autocomplete */}
            <div className="relative">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddMedicine(searchQuery);
                    }
                  }}
                  placeholder="Search medication name (e.g. Warfarin, Aspirin, Lisinopril, Metformin, Ibuprofen)..."
                  className="w-full pl-10 pr-24 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleAddMedicine(searchQuery)}
                  disabled={!searchQuery.trim()}
                  className="absolute right-2 top-1.5 px-3 py-1.5 rounded-lg bg-navy-900 text-white text-[11px] font-bold hover:bg-navy-800 disabled:opacity-40 transition-colors"
                >
                  + Add
                </button>
              </div>

              {/* Autocomplete Dropdown */}
              {showDropdown && searchResults.length > 0 && (
                <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto divide-y divide-slate-100">
                  {searchResults.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleAddMedicine(m.name)}
                      className="w-full text-left px-4 py-2.5 hover:bg-slate-50 transition-colors flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-900">{m.name}</span>
                        {m.genericName && (
                          <span className="text-slate-400 text-[11px] ml-2">({m.genericName})</span>
                        )}
                      </div>
                      <span className="text-[10px] font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded">
                        Formulary
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Selected Medicine Cards Grid */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                  Active Drug Combination ({selectedMeds.length})
                </span>
                <span className="text-[11px] text-slate-400">
                  {selectedMeds.length >= 2 ? (
                    <span className="text-emerald-700 font-semibold">
                      ✓ Ready ({((selectedMeds.length * (selectedMeds.length - 1)) / 2)} pairwise pairs)
                    </span>
                  ) : (
                    <span>Add at least {2 - selectedMeds.length} more medicine</span>
                  )}
                </span>
              </div>

              {selectedMeds.length === 0 ? (
                <div className="p-8 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 space-y-2">
                  <ShieldAlert className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-600">No medications selected yet</p>
                  <p className="text-[11px] text-slate-400">Search above or click quick-select buttons below</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {selectedMeds.map((name) => {
                    const found = catalogMedicines.find(
                      (m) =>
                        m.name.toLowerCase() === name.toLowerCase() ||
                        m.genericName?.toLowerCase() === name.toLowerCase()
                    );
                    return (
                      <div
                        key={name}
                        className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-2 shadow-2xs hover:border-teal-300 transition-colors"
                      >
                        <div>
                          <div className="font-bold text-xs text-navy-950">{name}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {found ? found.genericName : 'Therapeutic Agent'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveMedicine(name)}
                          className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                          title="Remove medicine"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Quick Formulary Chips */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Quick Select from Common Formulary:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {catalogMedicines.slice(0, 8).map((m) => {
                  const isSelected = selectedMeds.includes(m.name);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleAddMedicine(m.name)}
                      disabled={isSelected}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-all ${
                        isSelected
                          ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400 hover:text-teal-700'
                      }`}
                    >
                      + {m.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Submit Action */}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleCheckInteractions}
                disabled={loading || selectedMeds.length < 2}
                className="px-6 py-3 rounded-xl bg-navy-900 text-white font-bold text-xs uppercase tracking-wider hover:bg-navy-800 disabled:opacity-50 transition-all shadow-md flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-teal-400" />
                    <span>Cross-Checking Pharmacology Compendia...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 text-teal-400" />
                    <span>Evaluate Interactions ({selectedMeds.length} Medicines)</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Loading State Animation */}
          {loading && (
            <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center space-y-3">
              <div className="w-10 h-10 rounded-full border-4 border-teal-200 border-t-teal-600 animate-spin mx-auto" />
              <div className="font-bold text-xs text-navy-950">
                Scanning pairwise permutations across verified clinical compendia...
              </div>
              <p className="text-[11px] text-slate-400">
                Cross-referencing CYP metabolic pathways, protein-binding displacement, and hemostatic risks
              </p>
            </div>
          )}

          {/* Interaction Results Section */}
          {result && !loading && (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6 animate-fade-in">
              {/* Results Top Card */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-navy-950 text-base">Interaction Assessment Report</h3>
                    <Badge status={result.severity} size="md" />
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Evaluated {result.totalPairsChecked} drug pairs across: <strong>{result.medicinesChecked?.join(', ')}</strong>
                  </p>
                </div>

                <div className="text-right text-[11px] text-slate-400">
                  <div>Data Source: {result.sourceProvider}</div>
                  <div>Last Updated: {result.lastUpdated}</div>
                </div>
              </div>

              {/* Clinical Summary */}
              <div
                className={`p-4 rounded-xl border text-xs leading-relaxed space-y-1 ${
                  result.severity === 'SEVERE'
                    ? 'bg-rose-50/70 border-rose-200 text-rose-950'
                    : result.severity === 'MODERATE'
                    ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                    : result.severity === 'MILD'
                    ? 'bg-teal-50/70 border-teal-200 text-teal-950'
                    : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                }`}
              >
                <div className="font-bold flex items-center gap-1.5 text-sm">
                  {result.severity === 'SEVERE' ? (
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  ) : result.severity === 'MODERATE' ? (
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                  <span>Executive Clinical Synthesis</span>
                </div>
                <p>{result.clinicalSummary}</p>
              </div>

              {/* Identified Interactions List */}
              <div className="space-y-3">
                <h4 className="font-bold text-xs text-navy-950 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-teal-600" />
                  <span>Documented Interaction Pairs ({result.interactions?.length || 0})</span>
                </h4>

                {result.interactions?.length === 0 ? (
                  <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      No major registered contraindications between the selected pharmaceutical agents in standard therapeutic dosages.
                    </span>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {result.interactions.map((inter, idx) => (
                      <div
                        key={idx}
                        className={`p-5 rounded-2xl border space-y-3 text-xs ${
                          inter.severity === 'SEVERE'
                            ? 'bg-rose-50/60 border-rose-300'
                            : inter.severity === 'MODERATE'
                            ? 'bg-amber-50/60 border-amber-300'
                            : 'bg-teal-50/60 border-teal-300'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <span className="font-extrabold text-sm text-navy-950 flex items-center gap-2">
                            <span>{inter.medicineA}</span>
                            <span className="text-rose-500">⚡</span>
                            <span>{inter.medicineB}</span>
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-500 font-semibold">Evidence: {inter.evidenceLevel}</span>
                            <Badge status={inter.severity} size="sm" />
                          </div>
                        </div>

                        {/* Description */}
                        <div>
                          <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wider mb-0.5">
                            Clinical Description:
                          </span>
                          <p className="text-slate-800 leading-relaxed font-medium">{inter.description}</p>
                        </div>

                        {/* Mechanism */}
                        {inter.mechanism && (
                          <div className="p-3 rounded-xl bg-white/85 border border-slate-200/80 text-slate-700">
                            <strong className="text-navy-950 block text-[10px] uppercase tracking-wider mb-0.5">
                              Pharmacological Mechanism:
                            </strong>
                            <p>{inter.mechanism}</p>
                          </div>
                        )}

                        {/* Mitigation Strategy */}
                        <div className="p-3 rounded-xl bg-white/85 border border-slate-200/80 text-slate-800">
                          <strong className="text-navy-950 block text-[10px] uppercase tracking-wider mb-0.5">
                            Clinical Management Protocol:
                          </strong>
                          <p>{inter.clinicalRecommendation}</p>
                        </div>

                        {/* Source Citation */}
                        <div className="pt-2 border-t border-slate-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[10px] text-slate-500">
                          <span>
                            <strong>Verified Source:</strong> {inter.sourceName}
                          </span>
                          <span>Last Reviewed: {inter.lastUpdated}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Benign / Non-Interacting Pairs */}
              {result.benignPairs && result.benignPairs.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wider">
                    Compatible Drug Pairs ({result.benignPairs.length})
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                    {result.benignPairs.map((pair, idx) => (
                      <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                        <span className="font-semibold text-slate-800">{pair.medicineA} + {pair.medicineB}</span>
                        <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          No Known Interaction
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Mandatory Professional Guidance Alert */}
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5 leading-relaxed">
                <Stethoscope className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-bold mb-0.5">Professional Medical Consultation Guidance:</strong>
                  <span>{result.consultationGuidance}</span>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        /* SEARCH HISTORY VIEW */
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-navy-950 text-sm flex items-center gap-2">
                <History className="w-4 h-4 text-teal-600" />
                <span>Drug Interaction Search History</span>
              </h3>
              <p className="text-xs text-slate-400">Past interaction screenings conducted on your account</p>
            </div>

            {searchHistory.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllHistory}
                className="text-xs text-rose-600 hover:text-rose-800 font-bold flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All History</span>
              </button>
            )}
          </div>

          {historyLoading ? (
            <div className="py-16 text-center text-slate-400 text-xs">Loading interaction history...</div>
          ) : searchHistory.length === 0 ? (
            <div className="py-16 text-center text-slate-400 text-xs">
              No interaction checks recorded yet. Run a check to populate history.
            </div>
          ) : (
            <div className="space-y-3">
              {searchHistory.map((h) => (
                <div
                  key={h.id}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs hover:border-teal-300 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-navy-950">
                        {Array.isArray(h.medicinesChecked) ? h.medicinesChecked.join(' + ') : h.medicinesChecked}
                      </span>
                      <Badge status={h.highestSeverity} size="sm" />
                    </div>
                    <div className="text-slate-500 text-[11px]">{h.resultsSummary}</div>
                    <div className="text-[10px] text-slate-400">
                      Checked on {new Date(h.checkedAt).toLocaleString()}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleReRunFromHistory(h.medicinesChecked)}
                      className="px-3 py-1.5 rounded-lg bg-teal-600 text-white font-bold text-xs hover:bg-teal-700 transition-colors flex items-center gap-1"
                    >
                      <span>Re-Run</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteHistoryItem(h.id)}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 transition-colors"
                      title="Delete record"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Clear History Confirmation */}
      <ConfirmModal
        isOpen={clearConfirmOpen}
        title="Clear Interaction Check History"
        message="Are you sure you want to delete all historical drug interaction screening queries? This action cannot be reversed."
        confirmText="Clear History"
        cancelText="Cancel"
        variant="danger"
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={executeClearAllHistory}
      />
    </div>
  );
}
