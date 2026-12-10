import React, { useState } from 'react';
import {
  RotateCcw,
  Hash,
  UserPlus,
  Trash2,
  Sparkles,
} from 'lucide-react';
import { ASNEmployee, SPTPackage, TujuanLokasi } from '../types';
import { formatPdfDate, getASNByNo } from '../utils/formatters';

interface InputSPTFormViewProps {
  asnDatabase: ASNEmployee[];
  nextStartIndex: number;
  onSavePackage: (pkg: SPTPackage) => void;
  onNotify: (msg: string, type?: 'success' | 'info' | 'warning') => void;
}

export const InputSPTFormView: React.FC<InputSPTFormViewProps> = ({
  asnDatabase,
  nextStartIndex,
  onSavePackage,
  onNotify,
}) => {
  const [kodeKlasifikasi, setKodeKlasifikasi] = useState('000.1.2.3/DPUPR-NGK');
  const [indeksSpt, setIndeksSpt] = useState<number>(nextStartIndex);
  const [indeksBulan, setIndeksBulan] = useState('07');
  const [indeksTahun, setIndeksTahun] = useState('2026');

  const [petugasIndices, setPetugasIndices] = useState<number[]>([6, 11]);

  const [maksud, setMaksud] = useState(
    'Dalam Rangka Monitoring & Evaluasi Konstruksi Jaringan Irigasi Teknis'
  );

  const [tujuan1, setTujuan1] = useState<TujuanLokasi>({
    desa: 'Desa Nggolombai, Kec. Aesesa',
    jabatanPejabat: 'Kepala Desa Nggolombai',
    namaPejabat: 'Yohanes Vianey',
    nipPejabat: '-',
  });
  const [tujuan2, setTujuan2] = useState<TujuanLokasi>({
    desa: '',
    jabatanPejabat: '',
    namaPejabat: '',
    nipPejabat: '',
  });
  const [tujuan3, setTujuan3] = useState<TujuanLokasi>({
    desa: '',
    jabatanPejabat: '',
    namaPejabat: '',
    nipPejabat: '',
  });

  const [tglBerangkat, setTglBerangkat] = useState('2026-07-20');
  const [tglKembali, setTglKembali] = useState('2026-07-21');
  const [lamaHari, setLamaHari] = useState(2);
  const [alatAngkut, setAlatAngkut] = useState('Kendaraan Pribadi');
  const [tglTtd, setTglTtd] = useState('2026-07-20');
  const [pejabatTtdKode, setPejabatTtdKode] = useState<'1' | '2'>('1');
  const [bidang, setBidang] = useState('Sumber Daya Air');
  const [kodeRup, setKodeRup] = useState('28797272');
  const [kodeRekening, setKodeRekening] = useState(
    '1.03.02.2.02.0002.5.1.02.04.001.00003'
  );
  const [sumberDana, setSumberDana] = useState('Pendapatan transfer antar Daerah');
  const [biayaPerHari, setBiayaPerHari] = useState(170000);
  const [transportPP, setTransportPP] = useState(60000);

  const handleAddPetugasRow = () => {
    const nextNo = (petugasIndices.length % asnDatabase.length) + 1;
    setPetugasIndices([...petugasIndices, nextNo]);
  };

  const handleRemovePetugasRow = (idx: number) => {
    if (petugasIndices.length <= 1) return;
    setPetugasIndices(petugasIndices.filter((_, i) => i !== idx));
  };

  const handleChangePetugas = (idx: number, newAsnNo: number) => {
    setPetugasIndices(petugasIndices.map((v, i) => (i === idx ? newAsnNo : v)));
  };

  const handleLoadSample = () => {
    setIndeksSpt(715);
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
    setTujuan3({ desa: '', jabatanPejabat: '', namaPejabat: '', nipPejabat: '' });
    setPetugasIndices([6, 11, 7, 8, 12, 9]);
    onNotify('Form diisi dengan 6 personel tim survei geolistrik!', 'info');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nomorSpt = `${kodeKlasifikasi}/${indeksSpt}/${indeksBulan}/${indeksTahun}`;
    const totalPerOrang = lamaHari * biayaPerHari + transportPP;

    const tujuanList: TujuanLokasi[] = [tujuan1, tujuan2, tujuan3]
      .filter((t) => t.desa.trim().length > 0)
      .map((t) => ({
        desa: t.desa.trim(),
        jabatanPejabat: t.jabatanPejabat.trim() || 'Kepala Desa / Camat',
        namaPejabat: t.namaPejabat.trim() || '...........................',
        nipPejabat: t.nipPejabat.trim() || '-',
      }));

    const petugasArr = petugasIndices.map((asnNo, idx) => ({
      asnNo,
      nomorSpd: `${kodeKlasifikasi}/${indeksSpt + idx + 1}/${indeksBulan}/${indeksTahun}`,
      bruto: totalPerOrang,
      pfk: 0,
      neto: totalPerOrang,
      statusTx: 'Pending' as const,
    }));

    const newPackage: SPTPackage = {
      id: `spt-${Date.now()}`,
      kodeKlasifikasi,
      indeksSpt,
      indeksBulan,
      indeksTahun,
      nomorSpt,
      maksud,
      tujuanList,
      tempatBerangkat: 'Mbay',
      lamaHari,
      tglBerangkat: formatPdfDate(tglBerangkat),
      tglKembali: formatPdfDate(tglKembali),
      tglTtd: formatPdfDate(tglTtd),
      pejabatTtdKode,
      alatAngkut,
      bidang,
      kodeRekening,
      kodeRup: kodeRup.trim() || '-',
      sumberDana,
      biayaPerHari,
      transportPP,
      statusBayar: 'Pending Transfer',
      petugas: petugasArr,
      hasilLaporan: `Telah melaksanakan tugas ${maksud} di ${tujuanList
        .map((t) => t.desa)
        .join(', ')}.\n1. Seluruh rangkaian kegiatan berjalan lancar sesuai target teknis lapangan.\n2. Data pengukuran dan koordinat lokasi terlampir.`,
      usulSaran:
        'Hasil kegiatan lapangan agar segera ditindaklanjuti pada tahapan pelaksanaan berikutnya.',
      visualDocs: [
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

    onSavePackage(newPackage);
    setIndeksSpt(indeksSpt + petugasArr.length + 1);
  };

  const previewSpt = `${kodeKlasifikasi}/${indeksSpt}/${indeksBulan}/${indeksTahun}`;
  const startSpd = indeksSpt + 1;
  const endSpd = indeksSpt + petugasIndices.length;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Header Form */}
        <div className="bg-gradient-to-r from-[#0F294A] to-[#1D4ED8] px-6 py-5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="px-2.5 py-0.5 rounded bg-amber-400 text-[#0F294A] text-[10px] font-extrabold uppercase tracking-wider">
              Format Isian Standar DPUPR Nagekeo
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold mt-1">
              FORMAT ISIAN SPT DAN SPPD DALAM / LUAR DAERAH
            </h2>
            <p className="text-xs text-blue-200 mt-0.5">
              Lengkapi kolom isian berikut. Sistem otomatis menarik NIP, Pangkat, Jabatan & Rekening Bank NTT dari Data Master ASN.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadSample}
            className="px-3.5 py-2 bg-white/15 hover:bg-white/25 border border-white/25 rounded-xl text-xs font-bold text-amber-300 flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Muat Contoh Geolistrik</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* BAGIAN 1: PENOMORAN SURAT */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F294A] flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#0F294A] text-amber-400 flex items-center justify-center font-bold">
                1
              </span>
              <span>Penomoran Surat Perintah Tugas (SPT) & Surat Perjalanan Dinas (SPD)</span>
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
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono font-bold"
                />
                <span className="text-[10px] text-slate-500">
                  Nomor SPD otomatis berurutan (+1, +2, dst)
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
                Nomor SPD Petugas:{' '}
                <strong className="font-mono">
                  {startSpd} s/d {endSpd}
                </strong>
              </span>
            </div>
          </div>

          {/* BAGIAN 2: PETUGAS YANG DIPERINTAHKAN */}
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#0F294A] flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-[#0F294A] text-amber-400 flex items-center justify-center font-bold">
                  2
                </span>
                <span>Daftar Pegawai yang Diperintahkan (Orang ke-1 s/d Orang ke-6+)</span>
              </h3>
              <button
                type="button"
                onClick={handleAddPetugasRow}
                className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>+ Tambah Orang Petugas</span>
              </button>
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
                      <span className="w-7 h-7 rounded-lg bg-amber-400 text-[#0F294A] font-extrabold text-xs flex items-center justify-center flex-shrink-0">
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
              <span>Maksud Perjalanan & Tempat Tujuan (Hingga 3 Desa/Lokasi + Pejabat Pengesah Visum)</span>
            </h3>

            <div>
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
                    onChange={(e) => setTujuan1({ ...tujuan1, desa: e.target.value })}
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
                    onChange={(e) => setTujuan2({ ...tujuan2, desa: e.target.value })}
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
                    onChange={(e) => setTujuan3({ ...tujuan3, desa: e.target.value })}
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
              <span>Jadwal Pelaksanaan, Pejabat Penandatangan & Pembebanan Anggaran DPA</span>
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
                  onChange={(e) => setTglBerangkat(e.target.value)}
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
                  onChange={(e) => setTglKembali(e.target.value)}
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
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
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
                  <option value="Angkutan Umum / Darat">Angkutan Umum / Darat</option>
                  <option value="Pesawat Udara / Laut">Pesawat Udara / Laut</option>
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
                  onChange={(e) => setPejabatTtdKode(e.target.value as '1' | '2')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-[#0F294A]"
                >
                  <option value="1">1 - Kepala Dinas (SYARIFUDIN IBRAHIM, ST)</option>
                  <option value="2">2 - Sekretaris Dinas (ANSELMUS MERE, SE)</option>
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

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                    onChange={(e) => setBiayaPerHari(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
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
                    onChange={(e) => setTransportPP(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Tombol Submit */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              className="px-6 py-3 bg-gradient-to-r from-[#0F294A] via-blue-800 to-blue-700 hover:from-blue-900 hover:to-blue-800 text-white text-xs sm:text-sm font-extrabold rounded-xl shadow-lg shadow-blue-900/20 flex items-center gap-2 transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>Simpan & Generate Semua Dokumen (SPT, SPD, Laporan, Kwitansi)</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
