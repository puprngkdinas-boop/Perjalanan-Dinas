import React, { useState, useEffect, useMemo } from 'react';
import {
  RotateCcw,
  Hash,
  UserPlus,
  Trash2,
  Sparkles,
  Users,
  Minus,
  Plus,
  Wallet,
  AlertTriangle,
  CheckCircle2,
  X,
} from 'lucide-react';
import { ASNEmployee, DPABudgetItem, SPTPackage, TujuanLokasi } from '../types';
import {
  formatPdfDate,
  formatRp,
  getASNByNo,
  parsePdfDateToIso,
} from '../utils/formatters';

interface InputSPTFormViewProps {
  asnDatabase: ASNEmployee[];
  dpaBudgets: DPABudgetItem[];
  sptPackages: SPTPackage[];
  nextStartIndex: number;
  editingPackage?: SPTPackage | null;
  onCancelEdit?: () => void;
  onSavePackage: (pkg: SPTPackage, isEdit: boolean) => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

const EMPTY_TUJUAN: TujuanLokasi = {
  desa: '',
  jabatanPejabat: '',
  namaPejabat: '',
  nipPejabat: '',
};

export const InputSPTFormView: React.FC<InputSPTFormViewProps> = ({
  asnDatabase,
  dpaBudgets,
  sptPackages,
  nextStartIndex,
  editingPackage,
  onCancelEdit,
  onSavePackage,
  onNotify,
}) => {
  const isEditing = Boolean(editingPackage);

  const [kodeKlasifikasi, setKodeKlasifikasi] = useState('000.1.2.3/DPUPR-NGK');
  const [indeksSpt, setIndeksSpt] = useState<number>(nextStartIndex);
  const [indeksBulan, setIndeksBulan] = useState('07');
  const [indeksTahun, setIndeksTahun] = useState('2026');

  const [petugasIndices, setPetugasIndices] = useState<number[]>([6, 11]);
  const [tempatBerangkat, setTempatBerangkat] = useState('Mbay');
  const [maksud, setMaksud] = useState(
    'Dalam Rangka Monitoring & Evaluasi Konstruksi Jaringan Irigasi Teknis'
  );

  const [tujuan1, setTujuan1] = useState<TujuanLokasi>({
    desa: 'Desa Nggolombai, Kec. Aesesa',
    jabatanPejabat: 'Kepala Desa Nggolombai',
    namaPejabat: 'Yohanes Vianey',
    nipPejabat: '-',
  });
  const [tujuan2, setTujuan2] = useState<TujuanLokasi>({ ...EMPTY_TUJUAN });
  const [tujuan3, setTujuan3] = useState<TujuanLokasi>({ ...EMPTY_TUJUAN });

  const [tglBerangkat, setTglBerangkat] = useState('2026-07-20');
  const [tglKembali, setTglKembali] = useState('2026-07-21');
  const [lamaHari, setLamaHari] = useState(2);
  const [alatAngkut, setAlatAngkut] = useState('Kendaraan Pribadi');
  const [tglTtd, setTglTtd] = useState('2026-07-20');
  const [pejabatTtdKode, setPejabatTtdKode] = useState<'1' | '2'>('1');
  const [bidang, setBidang] = useState('Sumber Daya Air');
  const [kodeRup, setKodeRup] = useState('28797272');
  const [kodeRekening, setKodeRekening] = useState(
    dpaBudgets[0]?.kodeRekening || '1.03.02.2.02.0002.5.1.02.04.001.00003'
  );
  const [sumberDana, setSumberDana] = useState(
    dpaBudgets[0]?.sumberDana || 'Pendapatan transfer antar Daerah'
  );
  const [biayaPerHari, setBiayaPerHari] = useState(170000);
  const [transportPP, setTransportPP] = useState(60000);

  // Sync form when switching between New Mode and Edit Mode
  useEffect(() => {
    if (editingPackage) {
      setKodeKlasifikasi(editingPackage.kodeKlasifikasi);
      setIndeksSpt(editingPackage.indeksSpt);
      setIndeksBulan(editingPackage.indeksBulan);
      setIndeksTahun(editingPackage.indeksTahun);
      setPetugasIndices(editingPackage.petugas.map((p) => p.asnNo));
      setTempatBerangkat(editingPackage.tempatBerangkat || 'Mbay');
      setMaksud(editingPackage.maksud);
      setTujuan1(editingPackage.tujuanList[0] || { ...EMPTY_TUJUAN });
      setTujuan2(editingPackage.tujuanList[1] || { ...EMPTY_TUJUAN });
      setTujuan3(editingPackage.tujuanList[2] || { ...EMPTY_TUJUAN });
      setTglBerangkat(
        editingPackage.tglBerangkatIso ||
          parsePdfDateToIso(editingPackage.tglBerangkat)
      );
      setTglKembali(
        editingPackage.tglKembaliIso ||
          parsePdfDateToIso(editingPackage.tglKembali)
      );
      setTglTtd(
        editingPackage.tglTtdIso || parsePdfDateToIso(editingPackage.tglTtd)
      );
      setLamaHari(editingPackage.lamaHari);
      setAlatAngkut(editingPackage.alatAngkut);
      setPejabatTtdKode(editingPackage.pejabatTtdKode);
      setBidang(editingPackage.bidang);
      setKodeRup(editingPackage.kodeRup);
      setKodeRekening(editingPackage.kodeRekening);
      setSumberDana(editingPackage.sumberDana);
      setBiayaPerHari(editingPackage.biayaPerHari);
      setTransportPP(editingPackage.transportPP);
    } else {
      setIndeksSpt(nextStartIndex);
    }
  }, [editingPackage, nextStartIndex]);

  const syncDurationFromDates = (startIso: string, endIso: string) => {
    if (!startIso || !endIso) return;
    const d1 = new Date(startIso);
    const d2 = new Date(endIso);
    if (!isNaN(d1.getTime()) && !isNaN(d2.getTime()) && d2 >= d1) {
      const diff =
        Math.round((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      setLamaHari(Math.max(1, diff));
    }
  };

  const handleSetPersonCount = (targetCount: number) => {
    const safeCount = Math.max(1, Math.min(25, targetCount));
    if (safeCount === petugasIndices.length) return;
    if (safeCount < petugasIndices.length) {
      setPetugasIndices(petugasIndices.slice(0, safeCount));
      return;
    }
    const updated = [...petugasIndices];
    while (updated.length < safeCount) {
      const candidate =
        asnDatabase.find((a) => !updated.includes(a.no))?.no ||
        ((updated.length % asnDatabase.length) + 1);
      updated.push(candidate);
    }
    setPetugasIndices(updated);
  };

  const handleAddPetugasRow = () => {
    handleSetPersonCount(petugasIndices.length + 1);
  };

  const handleRemovePetugasRow = (idx: number) => {
    if (petugasIndices.length <= 1) return;
    setPetugasIndices(petugasIndices.filter((_, i) => i !== idx));
  };

  const handleChangePetugas = (idx: number, newAsnNo: number) => {
    setPetugasIndices(petugasIndices.map((v, i) => (i === idx ? newAsnNo : v)));
  };

  const handleSelectDpaItem = (dpaId: string) => {
    const found = dpaBudgets.find((d) => d.id === dpaId);
    if (!found) return;
    setBidang(found.bidang);
    setKodeRekening(found.kodeRekening);
    setSumberDana(found.sumberDana);
  };

  const handleLoadSample = () => {
    setIndeksSpt(nextStartIndex);
    setIndeksBulan('07');
    setMaksud('Dalam Rangka Survey Geolistrik Air Tanah Tahap II');
    setTujuan1({
      desa: 'Desa Nggolombai',
      jabatanPejabat: 'Kepala Desa Nggolombai',
      namaPejabat: 'Yohanes Vianey',
      nipPejabat: '-',
    });
    setTujuan2({
      desa: 'Desa Tendatoto',
      jabatanPejabat: 'Kepala Desa Tendatoto',
      namaPejabat: 'Albertus Dae',
      nipPejabat: '-',
    });
    setTujuan3({ ...EMPTY_TUJUAN });
    setPetugasIndices([6, 11, 7, 8, 12, 9]);
    onNotify('Form diisi dengan 6 personel tim survei geolistrik!', 'info');
  };

  const totalPerOrang = lamaHari * biayaPerHari + transportPP;
  const totalPaketIni = totalPerOrang * petugasIndices.length;

  // Hitung kontrol ketersediaan anggaran DPA untuk kode rekening aktif
  const budgetCheck = useMemo(() => {
    const matchedDpa = dpaBudgets.find(
      (d) => d.kodeRekening.trim() === kodeRekening.trim()
    );
    const terpakaiSebelumnya = sptPackages
      .filter(
        (p) =>
          p.kodeRekening.trim() === kodeRekening.trim() &&
          (!editingPackage || p.id !== editingPackage.id)
      )
      .reduce(
        (sum, p) => sum + p.petugas.reduce((s, pet) => s + pet.bruto, 0),
        0
      );

    const pagu = matchedDpa ? matchedDpa.paguAnggaran : 0;
    const sisaSebelum = pagu - terpakaiSebelumnya;
    const sisaSetelah = sisaSebelum - totalPaketIni;

    return {
      matchedDpa,
      pagu,
      terpakaiSebelumnya,
      sisaSebelum,
      sisaSetelah,
    };
  }, [dpaBudgets, sptPackages, kodeRekening, editingPackage, totalPaketIni]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nomorSpt = `${kodeKlasifikasi}/${indeksSpt}/${indeksBulan}/${indeksTahun}`;

    const tujuanList: TujuanLokasi[] = [tujuan1, tujuan2, tujuan3]
      .filter((t) => t.desa.trim().length > 0)
      .map((t) => ({
        desa: t.desa.trim(),
        jabatanPejabat: t.jabatanPejabat.trim() || 'Kepala Desa / Camat',
        namaPejabat: t.namaPejabat.trim() || '...........................',
        nipPejabat: t.nipPejabat.trim() || '-',
      }));

    const petugasArr = petugasIndices.map((asnNo, idx) => {
      const existingPerson = editingPackage?.petugas[idx];
      const pfk = existingPerson?.pfk || 0;
      return {
        asnNo,
        nomorSpd: `${kodeKlasifikasi}/${indeksSpt + idx + 1}/${indeksBulan}/${indeksTahun}`,
        bruto: totalPerOrang,
        pfk,
        neto: Math.max(0, totalPerOrang - pfk),
        statusTx: existingPerson?.statusTx || ('Pending' as const),
      };
    });

    const allPaid =
      petugasArr.length > 0 &&
      petugasArr.every((p) => p.statusTx === 'Berhasil');

    const formattedBerangkat = formatPdfDate(tglBerangkat);
    const formattedKembali = formatPdfDate(tglKembali);
    const formattedTtd = formatPdfDate(tglTtd);

    const savedPackage: SPTPackage = {
      id: editingPackage ? editingPackage.id : `spt-${Date.now()}`,
      kodeKlasifikasi,
      indeksSpt,
      indeksBulan,
      indeksTahun,
      nomorSpt,
      maksud,
      tujuanList,
      tempatBerangkat: tempatBerangkat.trim() || 'Mbay',
      lamaHari,
      tglBerangkat: formattedBerangkat,
      tglKembali: formattedKembali,
      tglTtd: formattedTtd,
      tglBerangkatIso: tglBerangkat,
      tglKembaliIso: tglKembali,
      tglTtdIso: tglTtd,
      pejabatTtdKode,
      alatAngkut,
      bidang,
      kodeRekening: kodeRekening.trim(),
      kodeRup: kodeRup.trim() || '-',
      sumberDana,
      biayaPerHari,
      transportPP,
      statusBayar: allPaid ? 'Lunas Transfer' : 'Pending Transfer',
      petugas: petugasArr,
      hasilLaporan: editingPackage
        ? editingPackage.hasilLaporan
        : `Telah melaksanakan tugas ${maksud} di ${tujuanList
            .map((t) => t.desa)
            .join(', ')}.\n1. Seluruh rangkaian kegiatan berjalan lancar sesuai target teknis lapangan.\n2. Data pengukuran dan koordinat lokasi terlampir.`,
      usulSaran: editingPackage
        ? editingPackage.usulSaran
        : 'Hasil kegiatan lapangan agar segera ditindaklanjuti pada tahapan pelaksanaan berikutnya.',
      visualDocs: editingPackage
        ? editingPackage.visualDocs
        : [
            {
              caption: `Dokumentasi Lapangan - ${tujuanList[0]?.desa || 'Lokasi Tugas'}`,
              timestamp: `${tglBerangkat} 10:15`,
              coords: '-8.64132, 121.45596',
              color: 'from-blue-800 to-indigo-900',
            },
            {
              caption: 'Verifikasi Teknis Bersama Aparat Setempat',
              timestamp: `${tglBerangkat} 13:30`,
              coords: '-8.64210, 121.45720',
              color: 'from-emerald-700 to-teal-900',
            },
          ],
    };

    onSavePackage(savedPackage, isEditing);
    if (!isEditing) {
      setIndeksSpt(indeksSpt + petugasArr.length + 1);
    }
  };

  const previewSpt = `${kodeKlasifikasi}/${indeksSpt}/${indeksBulan}/${indeksTahun}`;
  const startSpd = indeksSpt + 1;
  const endSpd = indeksSpt + petugasIndices.length;

  const matchedDpaId =
    dpaBudgets.find((d) => d.kodeRekening.trim() === kodeRekening.trim())?.id ||
    '';

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Header Form */}
        <div className="bg-gradient-to-r from-[#0F294A] to-[#1D4ED8] px-6 py-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="px-2.5 py-0.5 rounded bg-amber-400 text-[#0F294A] text-[10px] font-extrabold uppercase tracking-wider">
              {isEditing
                ? `Mode Edit & Sinkronisasi: ${editingPackage?.nomorSpt}`
                : 'Format Isian Standar DPUPR Nagekeo'}
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold mt-1">
              {isEditing
                ? 'UBAH ISIAN SPT & SPPD (OTOMATIS SINKRON KE SEMUA DOKUMEN)'
                : 'FORMAT ISIAN SPT DAN SPPD DALAM / LUAR DAERAH'}
            </h2>
            <p className="text-xs text-blue-200 mt-0.5">
              Setiap perubahan jumlah personel, tanggal, tujuan, maupun biaya otomatis tersinkron ke SPT/SPD, Laporan, Kwitansi, Daftar Bayar & Sisa Pagu DPA.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {isEditing && onCancelEdit ? (
              <button
                type="button"
                onClick={onCancelEdit}
                className="px-3.5 py-2 bg-rose-500/80 hover:bg-rose-600 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Batal Edit</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLoadSample}
                className="px-3.5 py-2 bg-white/15 hover:bg-white/25 border border-white/25 rounded-xl text-xs font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Muat Contoh 6 Orang</span>
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* BAGIAN 1: PENOMORAN SURAT */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F294A] flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#0F294A] text-amber-400 flex items-center justify-center font-bold">
                1
              </span>
              <span>
                Penomoran Surat Perintah Tugas (SPT) & Surat Perjalanan Dinas (SPD)
              </span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kode Klasifikasi Surat
                </label>
                <input
                  type="text"
                  required
                  value={kodeKlasifikasi}
                  onChange={(e) => setKodeKlasifikasi(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono font-bold text-[#0F294A]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Indeks Nomor SPT (Awal)
                </label>
                <input
                  type="number"
                  required
                  value={indeksSpt}
                  onChange={(e) => setIndeksSpt(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono font-bold tabular-nums"
                />
                <span className="text-[10px] text-slate-500">
                  Nomor SPD otomatis berurutan (+1 s/d +{petugasIndices.length})
                </span>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Indeks Bulan (2 Digit)
                </label>
                <select
                  value={indeksBulan}
                  onChange={(e) => setIndeksBulan(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono font-bold"
                >
                  <option value="01">01 (Januari)</option>
                  <option value="02">02 (Februari)</option>
                  <option value="03">03 (Maret)</option>
                  <option value="04">04 (April)</option>
                  <option value="05">05 (Mei)</option>
                  <option value="06">06 (Juni)</option>
                  <option value="07">07 (Juli)</option>
                  <option value="08">08 (Agustus)</option>
                  <option value="09">09 (September)</option>
                  <option value="10">10 (Oktober)</option>
                  <option value="11">11 (November)</option>
                  <option value="12">12 (Desember)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Indeks Tahun
                </label>
                <input
                  type="text"
                  required
                  value={indeksTahun}
                  onChange={(e) => setIndeksTahun(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono font-bold"
                />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-amber-900 flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5" />
                Pratinjau Nomor SPT:{' '}
                <strong className="font-mono text-[#0F294A]">{previewSpt}</strong>
              </span>
              <span className="font-semibold text-blue-900">
                Nomor SPD Petugas ({petugasIndices.length} Orang):{' '}
                <strong className="font-mono">
                  {startSpd} s/d {endSpd}
                </strong>
              </span>
            </div>
          </div>

          {/* BAGIAN 2: PETUGAS YANG DIPERINTAHKAN (JUMLAH ORANG BERFARIASI) */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F294A] flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-[#0F294A] text-amber-400 flex items-center justify-center font-bold">
                  2
                </span>
                <span>
                  Daftar Pegawai yang Diperintahkan (Jumlah Personel Fleksibel)
                </span>
              </h3>

              <div className="flex flex-wrap items-center gap-2">
                {/* Kontrol Jumlah Orang Bervariasi */}
                <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded-xl px-2.5 py-1 shadow-xs">
                  <Users className="w-3.5 h-3.5 text-blue-700" />
                  <span className="text-[11px] font-bold text-slate-600">
                    Jumlah Orang:
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleSetPersonCount(petugasIndices.length - 1)
                    }
                    disabled={petugasIndices.length <= 1}
                    aria-label="Kurangi Jumlah Orang"
                    className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={25}
                    value={petugasIndices.length}
                    onChange={(e) =>
                      handleSetPersonCount(Number(e.target.value) || 1)
                    }
                    className="w-10 text-center text-xs font-extrabold text-[#0F294A] font-mono outline-none tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleSetPersonCount(petugasIndices.length + 1)
                    }
                    aria-label="Tambah Jumlah Orang"
                    className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddPetugasRow}
                  className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Tambah Orang</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {petugasIndices.map((asnNo, idx) => {
                const asn = getASNByNo(asnDatabase, asnNo);
                const spdNum = `${kodeKlasifikasi}/${indeksSpt + idx + 1}/${indeksBulan}/${indeksTahun}`;

                return (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-sm"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-amber-400 text-[#0F294A] font-extrabold text-xs flex items-center justify-center flex-shrink-0 tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <label className="block text-[10px] font-bold uppercase text-slate-400">
                          Orang ke-{idx + 1} · No. SPD:{' '}
                          <span className="font-mono text-blue-700">{spdNum}</span>
                        </label>
                        <select
                          value={asn.no}
                          onChange={(e) =>
                            handleChangePetugas(idx, Number(e.target.value))
                          }
                          className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-[#0F294A] bg-slate-50"
                        >
                          {asnDatabase.map((a) => (
                            <option key={a.no} value={a.no}>
                              {a.no}. {a.nama} ({a.jabatan})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] bg-slate-50 px-3 py-2 rounded-lg border border-slate-100 lg:w-1/2">
                      <div>
                        <span className="text-slate-400 block text-[10px]">
                          NIP & Pangkat
                        </span>
                        <span className="font-mono font-semibold text-slate-700">
                          {asn.nip}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">
                          Tingkat Perjadin
                        </span>
                        <span className="font-bold text-amber-700">
                          Tingkat {asn.tingkat} ({asn.pangkat})
                        </span>
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <span className="text-slate-400 block text-[10px]">
                          Rek. Bank NTT Mbay
                        </span>
                        <span className="font-mono font-bold text-emerald-700">
                          {asn.rekening}
                        </span>
                      </div>
                    </div>

                    {petugasIndices.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemovePetugasRow(idx)}
                        title="Hapus Petugas"
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg text-xs font-bold cursor-pointer self-end lg:self-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* BAGIAN 3: MAKSUD & TEMPAT TUJUAN (HINGGA 3 DESA) */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F294A] flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#0F294A] text-amber-400 flex items-center justify-center font-bold">
                3
              </span>
              <span>
                Maksud Perjalanan & Tempat Tujuan (Hingga 3 Desa/Lokasi + Pejabat Pengesah Visum)
              </span>
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
              <div className="lg:col-span-3">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Maksud Perjalanan Dinas *
                </label>
                <textarea
                  rows={2}
                  required
                  value={maksud}
                  onChange={(e) => setMaksud(e.target.value)}
                  placeholder="Contoh: Dalam Rangka Survey Geolistrik air tanah di Desa Nggolombay"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tempat Berangkat *
                </label>
                <input
                  type="text"
                  required
                  value={tempatBerangkat}
                  onChange={(e) => setTempatBerangkat(e.target.value)}
                  placeholder="Mbay"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold outline-none focus:border-blue-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Tujuan 1 */}
              <div className="p-4 rounded-xl bg-white border border-blue-200 space-y-2.5 shadow-sm">
                <span className="inline-block px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[10px] font-bold">
                  Tujuan Pertama (Wajib)
                </span>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600">
                    Desa / Kecamatan Tujuan 1 *
                  </label>
                  <input
                    type="text"
                    required
                    value={tujuan1.desa}
                    onChange={(e) =>
                      setTujuan1({ ...tujuan1, desa: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600">
                    Jabatan Pejabat Pengesah
                  </label>
                  <input
                    type="text"
                    value={tujuan1.jabatanPejabat}
                    onChange={(e) =>
                      setTujuan1({ ...tujuan1, jabatanPejabat: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600">
                      Nama Pejabat
                    </label>
                    <input
                      type="text"
                      value={tujuan1.namaPejabat}
                      onChange={(e) =>
                        setTujuan1({ ...tujuan1, namaPejabat: e.target.value })
                      }
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600">
                      NIP (Jika ada)
                    </label>
                    <input
                      type="text"
                      value={tujuan1.nipPejabat}
                      onChange={(e) =>
                        setTujuan1({ ...tujuan1, nipPejabat: e.target.value })
                      }
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5"
                    />
                  </div>
                </div>
              </div>

              {/* Tujuan 2 */}
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5">
                <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                  Tujuan Kedua (Opsional)
                </span>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600">
                    Desa / Kecamatan Tujuan 2
                  </label>
                  <input
                    type="text"
                    value={tujuan2.desa}
                    onChange={(e) =>
                      setTujuan2({ ...tujuan2, desa: e.target.value })
                    }
                    placeholder="Diisi jika ke dua desa..."
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600">
                    Jabatan Pejabat Pengesah
                  </label>
                  <input
                    type="text"
                    value={tujuan2.jabatanPejabat}
                    onChange={(e) =>
                      setTujuan2({ ...tujuan2, jabatanPejabat: e.target.value })
                    }
                    placeholder="Contoh: Kepala Desa Tendatoto"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600">
                      Nama Pejabat
                    </label>
                    <input
                      type="text"
                      value={tujuan2.namaPejabat}
                      onChange={(e) =>
                        setTujuan2({ ...tujuan2, namaPejabat: e.target.value })
                      }
                      placeholder="Nama Pejabat"
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600">
                      NIP (Jika ada)
                    </label>
                    <input
                      type="text"
                      value={tujuan2.nipPejabat}
                      onChange={(e) =>
                        setTujuan2({ ...tujuan2, nipPejabat: e.target.value })
                      }
                      placeholder="-"
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5"
                    />
                  </div>
                </div>
              </div>

              {/* Tujuan 3 */}
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5">
                <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                  Tujuan Ketiga (Opsional)
                </span>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600">
                    Desa / Kecamatan Tujuan 3
                  </label>
                  <input
                    type="text"
                    value={tujuan3.desa}
                    onChange={(e) =>
                      setTujuan3({ ...tujuan3, desa: e.target.value })
                    }
                    placeholder="Diisi jika ke tiga desa..."
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600">
                    Jabatan Pejabat Pengesah
                  </label>
                  <input
                    type="text"
                    value={tujuan3.jabatanPejabat}
                    onChange={(e) =>
                      setTujuan3({ ...tujuan3, jabatanPejabat: e.target.value })
                    }
                    placeholder="Contoh: Camat Aesesa"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600">
                      Nama Pejabat
                    </label>
                    <input
                      type="text"
                      value={tujuan3.namaPejabat}
                      onChange={(e) =>
                        setTujuan3({ ...tujuan3, namaPejabat: e.target.value })
                      }
                      placeholder="Nama Pejabat"
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-600">
                      NIP (Jika ada)
                    </label>
                    <input
                      type="text"
                      value={tujuan3.nipPejabat}
                      onChange={(e) =>
                        setTujuan3({ ...tujuan3, nipPejabat: e.target.value })
                      }
                      placeholder="-"
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* BAGIAN 4: WAKTU, ALAT ANGKUT, PENANDATANGAN & ANGGARAN DPA */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F294A] flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#0F294A] text-amber-400 flex items-center justify-center font-bold">
                4
              </span>
              <span>
                Jadwal Pelaksanaan, Pejabat Penandatangan & Pembebanan Anggaran DPA
              </span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tanggal Berangkat *
                </label>
                <input
                  type="date"
                  required
                  value={tglBerangkat}
                  onChange={(e) => {
                    const nextStart = e.target.value;
                    setTglBerangkat(nextStart);
                    syncDurationFromDates(nextStart, tglKembali);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tanggal Harus Kembali *
                </label>
                <input
                  type="date"
                  required
                  value={tglKembali}
                  onChange={(e) => {
                    const nextEnd = e.target.value;
                    setTglKembali(nextEnd);
                    syncDurationFromDates(tglBerangkat, nextEnd);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Lama Perjalanan (Hari) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={lamaHari}
                  onChange={(e) => setLamaHari(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Alat Angkut yang Digunakan *
                </label>
                <select
                  value={alatAngkut}
                  onChange={(e) => setAlatAngkut(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
                >
                  <option value="Kendaraan Pribadi">Kendaraan Pribadi</option>
                  <option value="Kendaraan Dinas">Kendaraan Dinas</option>
                  <option value="Angkutan Umum / Darat">
                    Angkutan Umum / Darat
                  </option>
                  <option value="Pesawat Udara / Laut">
                    Pesawat Udara / Laut
                  </option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tanggal Penandatanganan *
                </label>
                <input
                  type="date"
                  required
                  value={tglTtd}
                  onChange={(e) => setTglTtd(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pejabat Penandatangan (1=Kadis, 2=Sekdis)
                </label>
                <select
                  value={pejabatTtdKode}
                  onChange={(e) =>
                    setPejabatTtdKode(e.target.value as '1' | '2')
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-[#0F294A]"
                >
                  <option value="1">
                    1 - Kepala Dinas (SYARIFUDIN IBRAHIM, ST)
                  </option>
                  <option value="2">
                    2 - Sekretaris Dinas (ANSELMUS MERE, SE)
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Bidang *
                </label>
                <select
                  value={bidang}
                  onChange={(e) => setBidang(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold"
                >
                  <option value="Sumber Daya Air">Sumber Daya Air</option>
                  <option value="Bina Marga">Bina Marga</option>
                  <option value="Cipta Karya">Cipta Karya</option>
                  <option value="Penataan Ruang">Penataan Ruang</option>
                  <option value="Sekretariat">Sekretariat</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Kode RUP (Opsional)
                </label>
                <input
                  type="text"
                  value={kodeRup}
                  onChange={(e) => setKodeRup(e.target.value)}
                  placeholder="Contoh: 28797272"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono"
                />
              </div>
            </div>

            {/* Pemilih Mata Anggaran DPA */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pilih Cepat Sub Kegiatan & Mata Anggaran DPA (TA 2026)
                </label>
                <select
                  value={matchedDpaId}
                  onChange={(e) => handleSelectDpaItem(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-blue-50/60 text-xs font-bold text-[#0F294A]"
                >
                  <option value="">-- Input Manual / Pilih Mata Anggaran DPA --</option>
                  {dpaBudgets.map((d) => (
                    <option key={d.id} value={d.id}>
                      [{d.bidang}] {d.kodeRekening} — {d.namaSubKegiatan}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mata Anggaran / Kode Rekening DPA *
                </label>
                <input
                  type="text"
                  required
                  value={kodeRekening}
                  onChange={(e) => setKodeRekening(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono font-bold text-blue-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Sumber Dana *
                </label>
                <input
                  type="text"
                  required
                  value={sumberDana}
                  onChange={(e) => setSumberDana(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Biaya/Hari (Rp)
                  </label>
                  <input
                    type="number"
                    step={10000}
                    required
                    value={biayaPerHari}
                    onChange={(e) =>
                      setBiayaPerHari(Number(e.target.value) || 0)
                    }
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Transport PP (Rp)
                  </label>
                  <input
                    type="number"
                    step={10000}
                    required
                    value={transportPP}
                    onChange={(e) =>
                      setTransportPP(Number(e.target.value) || 0)
                    }
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold tabular-nums"
                  />
                </div>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200 flex flex-col justify-center">
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  Total Estimasi SPT ({petugasIndices.length} Orang × {lamaHari}{' '}
                  Hari)
                </span>
                <span className="text-base font-extrabold text-[#0F294A] font-mono tabular-nums mt-0.5">
                  Rp {formatRp(totalPaketIni)}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">
                  Per orang: Rp {formatRp(totalPerOrang)}
                </span>
              </div>
            </div>

            {/* Panel Kontrol Ketersediaan Anggaran DPA Real-time */}
            <div
              className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                budgetCheck.matchedDpa
                  ? budgetCheck.sisaSetelah < 0
                    ? 'bg-rose-50 border-rose-300 text-rose-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {budgetCheck.matchedDpa ? (
                  budgetCheck.sisaSetelah < 0 ? (
                    <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  )
                ) : (
                  <Wallet className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div className="text-xs">
                  {budgetCheck.matchedDpa ? (
                    <>
                      <p className="font-bold">
                        Kontrol Pagu DPA: {budgetCheck.matchedDpa.namaSubKegiatan}
                      </p>
                      <p className="text-[11px] opacity-85 mt-0.5 font-mono tabular-nums">
                        Pagu: Rp {formatRp(budgetCheck.pagu)} · Terpakai:{' '}
                        Rp {formatRp(budgetCheck.terpakaiSebelumnya)} · Sisa
                        Sebelum SPT Ini: Rp {formatRp(budgetCheck.sisaSebelum)}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-bold">
                        Kode Rekening belum terdaftar di Master Pagu DPA
                      </p>
                      <p className="text-[11px] opacity-85 mt-0.5">
                        Anda tetap dapat menyimpan SPT ini, atau daftarkan pagu kode rekening di menu Kontrol Anggaran DPA.
                      </p>
                    </>
                  )}
                </div>
              </div>

              {budgetCheck.matchedDpa && (
                <div className="text-left sm:text-right shrink-0">
                  <span className="text-[10px] font-bold uppercase block opacity-75">
                    Sisa Pagu Setelah SPT Ini
                  </span>
                  <span
                    className={`text-sm font-extrabold font-mono tabular-nums ${
                      budgetCheck.sisaSetelah < 0
                        ? 'text-rose-700'
                        : 'text-emerald-700'
                    }`}
                  >
                    Rp {formatRp(budgetCheck.sisaSetelah)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Tombol Submit */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            {isEditing && onCancelEdit && (
              <button
                type="button"
                onClick={onCancelEdit}
                className="px-5 py-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold cursor-pointer"
              >
                Batalkan
              </button>
            )}
            <button
              type="submit"
              className="px-6 py-3 bg-gradient-to-r from-[#0F294A] via-blue-800 to-blue-700 hover:from-blue-900 hover:to-blue-800 text-white text-xs sm:text-sm font-extrabold rounded-xl shadow-lg shadow-blue-900/20 flex items-center gap-2 transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>
                {isEditing
                  ? 'Simpan Perubahan & Sinkronkan Semua Dokumen'
                  : 'Simpan & Generate Semua Dokumen (SPT, SPD, Laporan, Kwitansi)'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
