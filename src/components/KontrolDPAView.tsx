import React, { useMemo, useState } from 'react';
import {
  PlusCircle,
  Pencil,
  Save,
  X,
  AlertTriangle,
  CheckCircle2,
  Wallet,
  ArrowRight,
  Trash2,
} from 'lucide-react';
import { DPABudgetItem, SPTPackage } from '../types';
import { formatRp } from '../utils/formatters';

interface KontrolDPAViewProps {
  dpaBudgets: DPABudgetItem[];
  sptPackages: SPTPackage[];
  onSaveDpaItem: (item: DPABudgetItem) => void;
  onDeleteDpaItem: (id: string) => void;
  onFilterRekapByKodeRekening: (kodeRekening: string) => void;
}

export const KontrolDPAView: React.FC<KontrolDPAViewProps> = ({
  dpaBudgets,
  sptPackages,
  onSaveDpaItem,
  onDeleteDpaItem,
  onFilterRekapByKodeRekening,
}) => {
  const [bidangFilter, setBidangFilter] = useState('Semua');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPaguValue, setEditPaguValue] = useState<number>(0);

  // Add DPA form states
  const [newBidang, setNewBidang] = useState('Sumber Daya Air');
  const [newSubKegiatan, setNewSubKegiatan] = useState('');
  const [newKodeRekening, setNewKodeRekening] = useState('');
  const [newSumberDana, setNewSumberDana] = useState(
    'Pendapatan transfer antar Daerah'
  );
  const [newPagu, setNewPagu] = useState<number>(25000000);

  const budgetRows = useMemo(() => {
    return dpaBudgets
      .filter((d) => bidangFilter === 'Semua' || d.bidang === bidangFilter)
      .map((dpa) => {
        const matchingSpts = sptPackages.filter(
          (p) => p.kodeRekening.trim() === dpa.kodeRekening.trim()
        );
        let terpakai = 0;
        let tertransfer = 0;
        let pending = 0;
        let totalSpd = 0;

        matchingSpts.forEach((pkg) => {
          totalSpd += pkg.petugas.length;
          pkg.petugas.forEach((pet) => {
            terpakai += pet.bruto;
            if (pet.statusTx === 'Berhasil') tertransfer += pet.neto;
            else pending += pet.neto;
          });
        });

        const sisa = dpa.paguAnggaran - terpakai;
        const pct =
          dpa.paguAnggaran > 0
            ? Math.min(999, (terpakai / dpa.paguAnggaran) * 100)
            : 0;

        return {
          dpa,
          sptCount: matchingSpts.length,
          totalSpd,
          terpakai,
          tertransfer,
          pending,
          sisa,
          pct,
        };
      });
  }, [dpaBudgets, sptPackages, bidangFilter]);

  // Detect any SPT kodeRekening not registered in dpaBudgets
  const unregisteredAccounts = useMemo(() => {
    const registered = new Set(dpaBudgets.map((d) => d.kodeRekening.trim()));
    const map = new Map<
      string,
      { kodeRekening: string; bidang: string; sumberDana: string; terpakai: number; sptCount: number }
    >();

    sptPackages.forEach((pkg) => {
      const key = pkg.kodeRekening.trim();
      if (!registered.has(key)) {
        const pkgTotal = pkg.petugas.reduce((s, p) => s + p.bruto, 0);
        const existing = map.get(key);
        if (existing) {
          existing.terpakai += pkgTotal;
          existing.sptCount += 1;
        } else {
          map.set(key, {
            kodeRekening: key,
            bidang: pkg.bidang,
            sumberDana: pkg.sumberDana,
            terpakai: pkgTotal,
            sptCount: 1,
          });
        }
      }
    });

    return Array.from(map.values());
  }, [dpaBudgets, sptPackages]);

  const totals = useMemo(() => {
    const totalPagu = budgetRows.reduce((s, r) => s + r.dpa.paguAnggaran, 0);
    const totalTerpakai = budgetRows.reduce((s, r) => s + r.terpakai, 0);
    const totalTertransfer = budgetRows.reduce((s, r) => s + r.tertransfer, 0);
    const totalPending = budgetRows.reduce((s, r) => s + r.pending, 0);
    const totalSisa = totalPagu - totalTerpakai;
    const pct = totalPagu > 0 ? (totalTerpakai / totalPagu) * 100 : 0;

    return {
      totalPagu,
      totalTerpakai,
      totalTertransfer,
      totalPending,
      totalSisa,
      pct,
    };
  }, [budgetRows]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubKegiatan.trim() || !newKodeRekening.trim()) return;

    onSaveDpaItem({
      id: `dpa-${Date.now()}`,
      tahun: '2026',
      bidang: newBidang,
      namaSubKegiatan: newSubKegiatan.trim(),
      kodeRekening: newKodeRekening.trim(),
      sumberDana: newSumberDana.trim() || 'Pendapatan transfer antar Daerah',
      paguAnggaran: Math.max(0, newPagu),
    });

    setNewSubKegiatan('');
    setNewKodeRekening('');
    setNewPagu(25000000);
    setShowAddForm(false);
  };

  const handleQuickRegister = (u: {
    kodeRekening: string;
    bidang: string;
    sumberDana: string;
    terpakai: number;
  }) => {
    onSaveDpaItem({
      id: `dpa-${Date.now()}`,
      tahun: '2026',
      bidang: u.bidang,
      namaSubKegiatan: `Sub Kegiatan Perjalanan Dinas (${u.bidang})`,
      kodeRekening: u.kodeRekening,
      sumberDana: u.sumberDana,
      paguAnggaran: Math.max(20000000, Math.ceil(u.terpakai / 5000000) * 5000000),
    });
  };

  return (
    <div className="space-y-6">
      {/* KPI Kontrol Anggaran DPA TA 2026 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-gradient-to-br from-[#0F294A] to-[#1D4ED8] rounded-2xl p-5 text-white shadow-md">
          <p className="text-blue-200 text-xs font-semibold uppercase tracking-wider">
            Total Pagu DPA TA 2026
          </p>
          <h3 className="text-2xl font-extrabold mt-1.5 font-mono tabular-nums">
            Rp {formatRp(totals.totalPagu)}
          </h3>
          <p className="text-[11px] text-blue-200 mt-3 pt-2.5 border-t border-white/15">
            {budgetRows.length} Mata Anggaran / Kode Rekening aktif
          </p>
        </div>

        <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl p-5 text-white shadow-md">
          <p className="text-amber-50 text-xs font-semibold uppercase tracking-wider">
            Realisasi Terpakai (SPT/SPD)
          </p>
          <h3 className="text-2xl font-extrabold mt-1.5 font-mono tabular-nums">
            Rp {formatRp(totals.totalTerpakai)}
          </h3>
          <p className="text-[11px] text-amber-50 mt-3 pt-2.5 border-t border-white/20 font-mono tabular-nums">
            Cair: Rp {formatRp(totals.totalTertransfer)} · Pending: Rp{' '}
            {formatRp(totals.totalPending)}
          </p>
        </div>

        <div
          className={`rounded-2xl p-5 text-white shadow-md ${
            totals.totalSisa < 0
              ? 'bg-gradient-to-br from-rose-600 to-red-800'
              : 'bg-gradient-to-br from-emerald-600 to-teal-800'
          }`}
        >
          <p className="text-emerald-100 text-xs font-semibold uppercase tracking-wider">
            Sisa Anggaran Belum Terpakai
          </p>
          <h3 className="text-2xl font-extrabold mt-1.5 font-mono tabular-nums">
            Rp {formatRp(totals.totalSisa)}
          </h3>
          <p className="text-[11px] text-emerald-100 mt-3 pt-2.5 border-t border-white/15">
            {totals.totalSisa < 0
              ? 'Peringatan: Realisasi melebihi pagu DPA!'
              : 'Saldo tersedia untuk SPT berikutnya'}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <p className="text-slate-500 text-xs font-bold uppercase tracking-wider">
              Persentase Serapan DPA
            </p>
            <h3 className="text-3xl font-extrabold text-[#0F294A] mt-1.5 tabular-nums">
              {totals.pct.toFixed(1)}%
            </h3>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100">
            <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
              <div
                className={`h-2 rounded-full transition-all duration-500 ${
                  totals.pct > 100
                    ? 'bg-rose-600'
                    : totals.pct > 80
                      ? 'bg-amber-500'
                      : 'bg-emerald-600'
                }`}
                style={{ width: `${Math.min(100, totals.pct)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Peringatan Kode Rekening Belum Terdaftar */}
      {unregisteredAccounts.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Ditemukan {unregisteredAccounts.length} Kode Rekening pada SPT yang belum memiliki Pagu DPA:
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {unregisteredAccounts.map((u) => (
              <div
                key={u.kodeRekening}
                className="bg-white border border-amber-200 rounded-xl px-3 py-2 flex items-center gap-3 text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-[#0F294A] block">
                    {u.kodeRekening}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {u.bidang} · Terpakai Rp {formatRp(u.terpakai)} ({u.sptCount} SPT)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickRegister(u)}
                  className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-[#0F294A] font-bold text-[11px] cursor-pointer"
                >
                  + Set Pagu DPA
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Manajemen Pagu & Monitoring Per Kode Rekening DPA */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-extrabold text-[#0F294A] flex items-center gap-2">
              <Wallet className="w-5 h-5 text-blue-700" />
              <span>Kontrol Ketersediaan Anggaran DPA & Sisa Pagu (TA 2026)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Setiap SPT/SPPD yang diinput atau diedit otomatis mengurangi atau menyesuaikan sisa anggaran pada Kode Rekening DPA terkait.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={bidangFilter}
              onChange={(e) => setBidangFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700"
            >
              <option value="Semua">Semua Bidang DPUPR</option>
              <option value="Sumber Daya Air">Sumber Daya Air</option>
              <option value="Bina Marga">Bina Marga</option>
              <option value="Cipta Karya">Cipta Karya</option>
              <option value="Penataan Ruang">Penataan Ruang</option>
              <option value="Sekretariat">Sekretariat</option>
            </select>

            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="px-4 py-2 bg-[#0F294A] hover:bg-blue-900 text-white text-xs font-bold rounded-xl shadow flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-3.5 h-3.5 text-amber-400" />
              <span>Tambah Mata Anggaran DPA</span>
            </button>
          </div>
        </div>

        {/* Form Tambah Mata Anggaran DPA */}
        {showAddForm && (
          <form
            onSubmit={handleAddSubmit}
            className="p-5 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0F294A]">
                Tambah Sub Kegiatan & Kode Rekening DPA Tahun Berjalan (2026)
              </h3>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="text-xs text-slate-500 hover:text-rose-600 font-bold cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Bidang DPUPR *
                </label>
                <select
                  value={newBidang}
                  onChange={(e) => setNewBidang(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white font-semibold"
                >
                  <option value="Sumber Daya Air">Sumber Daya Air</option>
                  <option value="Bina Marga">Bina Marga</option>
                  <option value="Cipta Karya">Cipta Karya</option>
                  <option value="Penataan Ruang">Penataan Ruang</option>
                  <option value="Sekretariat">Sekretariat</option>
                </select>
              </div>
              <div className="lg:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Nama Sub Kegiatan DPA *
                </label>
                <input
                  type="text"
                  required
                  value={newSubKegiatan}
                  onChange={(e) => setNewSubKegiatan(e.target.value)}
                  placeholder="Contoh: Rehabilitasi Jaringan Irigasi Permukaan"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Pagu Anggaran Perjadin (Rp) *
                </label>
                <input
                  type="number"
                  step={500000}
                  min={0}
                  required
                  value={newPagu}
                  onChange={(e) => setNewPagu(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono font-bold bg-white tabular-nums"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Kode Rekening DPA *
                </label>
                <input
                  type="text"
                  required
                  value={newKodeRekening}
                  onChange={(e) => setNewKodeRekening(e.target.value)}
                  placeholder="1.03.02.2.02.0002.5.1.02.04.001.00004"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Sumber Dana *
                </label>
                <input
                  type="text"
                  required
                  value={newSumberDana}
                  onChange={(e) => setNewSumberDana(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan Mata Anggaran DPA</span>
              </button>
            </div>
          </form>
        )}

        {/* Tabel Kontrol Anggaran DPA */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0F294A] text-white text-[11px] font-bold uppercase tracking-wider">
                <th className="py-3 px-4">Bidang & Sub Kegiatan DPA</th>
                <th className="py-3 px-4">Kode Rekening & Sumber Dana</th>
                <th className="py-3 px-4 text-right">Pagu DPA (Rp)</th>
                <th className="py-3 px-4 text-right">Terpakai (Rp)</th>
                <th className="py-3 px-4 text-right">Sisa Belum Terpakai</th>
                <th className="py-3 px-4 w-44">Serapan & Status</th>
                <th className="py-3 px-4 text-center">Kontrol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {budgetRows.map((row) => {
                const { dpa, sptCount, totalSpd, terpakai, sisa, pct } = row;
                const isEditingThis = editingId === dpa.id;
                const isOver = sisa < 0;
                const isCritical = !isOver && pct >= 85;

                return (
                  <tr key={dpa.id} className="hover:bg-blue-50/35 transition-colors">
                    <td className="py-3.5 px-4 max-w-xs">
                      <span className="text-[11px] font-bold text-blue-800 block">
                        {dpa.bidang}
                      </span>
                      <p className="font-bold text-slate-800 mt-0.5 leading-snug">
                        {dpa.namaSubKegiatan}
                      </p>
                      <span className="text-[10px] text-slate-500">
                        {sptCount} SPT · {totalSpd} Lembar SPD tercatat
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-mono font-bold text-[#0F294A] block">
                        {dpa.kodeRekening}
                      </span>
                      <span className="text-[10px] text-slate-500 block mt-0.5">
                        {dpa.sumberDana}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono tabular-nums">
                      {isEditingThis ? (
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="number"
                            step={500000}
                            value={editPaguValue}
                            onChange={(e) =>
                              setEditPaguValue(Number(e.target.value) || 0)
                            }
                            className="w-32 px-2 py-1 rounded border border-blue-500 text-right font-bold text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onSaveDpaItem({
                                ...dpa,
                                paguAnggaran: Math.max(0, editPaguValue),
                              });
                              setEditingId(null);
                            }}
                            className="p-1.5 rounded bg-emerald-600 text-white cursor-pointer"
                            title="Simpan Pagu"
                          >
                            <Save className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 rounded bg-slate-200 text-slate-700 cursor-pointer"
                            title="Batal"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <span className="font-bold text-slate-800">
                          Rp {formatRp(dpa.paguAnggaran)}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono font-bold text-blue-700 tabular-nums">
                      Rp {formatRp(terpakai)}
                    </td>

                    <td
                      className={`py-3.5 px-4 text-right whitespace-nowrap font-mono font-extrabold tabular-nums ${
                        isOver ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      Rp {formatRp(sisa)}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                        <span className="tabular-nums">{pct.toFixed(1)}%</span>
                        <span
                          className={`inline-flex items-center gap-1 ${
                            isOver
                              ? 'text-rose-600'
                              : isCritical
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          {isOver ? (
                            <>
                              <AlertTriangle className="w-3 h-3" />
                              <span>Melebihi</span>
                            </>
                          ) : isCritical ? (
                            <>
                              <AlertTriangle className="w-3 h-3" />
                              <span>Menipis</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Aman</span>
                            </>
                          )}
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-1.5 rounded-full ${
                            isOver
                              ? 'bg-rose-600'
                              : isCritical
                                ? 'bg-amber-500'
                                : 'bg-emerald-600'
                          }`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(dpa.id);
                            setEditPaguValue(dpa.paguAnggaran);
                          }}
                          className="px-2 py-1 rounded bg-slate-100 hover:bg-[#0F294A] text-slate-700 hover:text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Pagu</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onFilterRekapByKodeRekening(dpa.kodeRekening)
                          }
                          className="px-2 py-1 rounded bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>SPT</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                        {dpaBudgets.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteDpaItem(dpa.id)}
                            title="Hapus Mata Anggaran"
                            className="p-1.5 rounded text-rose-500 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
