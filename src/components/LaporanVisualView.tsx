import React, { useState, useEffect } from 'react';
import { Printer, Compass, ImagePlus, Trash2 } from 'lucide-react';
import {
  ActiveMenuTab,
  ASNEmployee,
  SPTPackage,
  VisualDocItem,
} from '../types';
import { getASNByNo } from '../utils/formatters';
import { OfficialKopSurat } from './OfficialKopSurat';
import { RekapSourceBar } from './RekapSourceBar';

interface LaporanVisualViewProps {
  pkg: SPTPackage;
  sptPackages: SPTPackage[];
  asnDatabase: ASNEmployee[];
  onSelectPackage: (id: string) => void;
  onUpdateLaporan: (
    pkgId: string,
    hasilLaporan: string,
    usulSaran: string,
    visualDocs: VisualDocItem[]
  ) => void;
  onEditPackage: (pkg: SPTPackage) => void;
  onSwitchTab: (tab: ActiveMenuTab) => void;
}

export const LaporanVisualView: React.FC<LaporanVisualViewProps> = ({
  pkg,
  sptPackages,
  asnDatabase,
  onSelectPackage,
  onUpdateLaporan,
  onEditPackage,
  onSwitchTab,
}) => {
  const [hasil, setHasil] = useState(pkg.hasilLaporan);
  const [usul, setUsul] = useState(pkg.usulSaran);
  const [visualDocs, setVisualDocs] = useState<VisualDocItem[]>(pkg.visualDocs);

  useEffect(() => {
    setHasil(pkg.hasilLaporan);
    setUsul(pkg.usulSaran);
    setVisualDocs(pkg.visualDocs);
  }, [pkg]);

  const firstAsn = getASNByNo(asnDatabase, pkg.petugas[0]?.asnNo || 1);

  const handleApplyTextChange = (nextHasil: string, nextUsul: string) => {
    setHasil(nextHasil);
    setUsul(nextUsul);
    onUpdateLaporan(pkg.id, nextHasil, nextUsul, visualDocs);
  };

  const handleUpdateVisualField = (
    idx: number,
    field: 'caption' | 'timestamp' | 'coords',
    value: string
  ) => {
    const nextDocs = visualDocs.map((item, i) =>
      i === idx ? { ...item, [field]: value } : item
    );
    setVisualDocs(nextDocs);
    onUpdateLaporan(pkg.id, hasil, usul, nextDocs);
  };

  const handleUploadPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const now = new Date();
      const timestamp = `${String(now.getDate()).padStart(2, '0')}.${String(
        now.getMonth() + 1
      ).padStart(2, '0')}.${now.getFullYear()} ${String(
        now.getHours()
      ).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const nextDocs: VisualDocItem[] = [
        ...visualDocs,
        {
          caption: file.name.replace(/\.[^/.]+$/, ''),
          timestamp,
          coords: '-8.64135, 121.45590',
          color: 'from-blue-800 to-indigo-900',
          imageUrl: dataUrl,
        },
      ];
      setVisualDocs(nextDocs);
      onUpdateLaporan(pkg.id, hasil, usul, nextDocs);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveVisual = (idx: number) => {
    const nextDocs = visualDocs.filter((_, i) => i !== idx);
    setVisualDocs(nextDocs);
    onUpdateLaporan(pkg.id, hasil, usul, nextDocs);
  };

  return (
    <div className="space-y-6">
      <RekapSourceBar
        activeTab="laporan-visual"
        sptPackages={sptPackages}
        activePackage={pkg}
        onSelectPackage={onSelectPackage}
        onEditPackage={onEditPackage}
        onSwitchTab={onSwitchTab}
      />

      {/* Toolbar Editor Hasil Laporan & Visual */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-4 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-base font-extrabold text-[#0F294A]">
              Editor & Pratinjau Laporan Perjalanan Dinas & Data Visual
            </h2>
            <p className="text-xs text-slate-500">
              Nomor SPT, {pkg.petugas.length} SPD terlampir, tujuan & tanggal otomatis sinkron dengan isian SPT/SPD.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer">
              <ImagePlus className="w-3.5 h-3.5" />
              <span>Unggah Foto Lapangan</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleUploadPhoto}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#0F294A] text-xs font-extrabold shadow flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Laporan & Visual</span>
            </button>
          </div>
        </div>

        {/* Form Edit Cepat Hasil & Usul Saran */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              5. Hasil Perjalanan Dinas (Uraian Teknis & Koordinat Lapangan)
            </label>
            <textarea
              rows={3}
              value={hasil}
              onChange={(e) => handleApplyTextChange(e.target.value, usul)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs leading-relaxed outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              6. Usul / Saran Tindak Lanjut
            </label>
            <textarea
              rows={3}
              value={usul}
              onChange={(e) => handleApplyTextChange(hasil, e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs leading-relaxed outline-none focus:border-blue-600"
            />
          </div>
        </div>

        {/* Editor Keterangan & Koordinat Data Visual */}
        {visualDocs.length > 0 && (
          <div className="pt-2 border-t border-slate-100">
            <p className="text-[11px] font-bold text-slate-600 mb-2">
              Sesuaikan Keterangan, Waktu & Koordinat GPS Foto Dokumentasi:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {visualDocs.map((v, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-[11px]"
                >
                  <div className="flex items-center justify-between font-bold text-[#0F294A]">
                    <span>Dokumentasi #{i + 1}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveVisual(i)}
                      className="text-rose-600 hover:underline cursor-pointer text-[10px]"
                    >
                      Hapus
                    </button>
                  </div>
                  <input
                    type="text"
                    value={v.caption}
                    onChange={(e) =>
                      handleUpdateVisualField(i, 'caption', e.target.value)
                    }
                    placeholder="Keterangan foto"
                    className="w-full px-2 py-1 rounded border border-slate-300 bg-white text-[11px]"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      value={v.timestamp}
                      onChange={(e) =>
                        handleUpdateVisualField(i, 'timestamp', e.target.value)
                      }
                      placeholder="Tanggal & Jam"
                      className="w-full px-2 py-1 rounded border border-slate-300 bg-white font-mono text-[10px]"
                    />
                    <input
                      type="text"
                      value={v.coords}
                      onChange={(e) =>
                        handleUpdateVisualField(i, 'coords', e.target.value)
                      }
                      placeholder="Koordinat GPS"
                      className="w-full px-2 py-1 rounded border border-slate-300 bg-white font-mono text-[10px]"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Pratinjau Kertas Resmi Laporan Perjalanan Dinas + Lampiran Visual (A4 Portrait) */}
      <div className="official-paper official-paper-portrait print-container mx-auto p-6 sm:p-10 rounded-2xl shadow-lg border border-slate-300 text-[12.5px] leading-relaxed">
        <OfficialKopSurat />

        <div className="text-center mb-5">
          <h3 className="text-base font-bold underline uppercase tracking-wider">
            LAPORAN PERJALANAN DINAS
          </h3>
        </div>

        <table className="w-full mb-4 text-[13px]">
          <tbody>
            <tr>
              <td className="w-6 font-bold align-top py-1">1.</td>
              <td className="w-48 font-bold align-top py-1">
                SURAT PERINTAH TUGAS (SPT)
              </td>
              <td className="w-4 align-top py-1">:</td>
              <td className="py-1">
                Nomor: <strong>{pkg.nomorSpt}</strong>
                <br />
                Tanggal: {pkg.tglTtd} &nbsp; a.n.{' '}
                <strong>
                  {firstAsn.nama}
                  {pkg.petugas.length > 1 ? ', dkk' : ''}
                </strong>
              </td>
            </tr>
            <tr>
              <td className="font-bold align-top py-1" />
              <td className="font-bold align-top py-1">
                SURAT PERJALANAN DINAS (SPD)
              </td>
              <td className="align-top py-1">:</td>
              <td className="py-1">
                {pkg.petugas.map((p) => {
                  const asn = getASNByNo(asnDatabase, p.asnNo);
                  return (
                    <div key={p.nomorSpd} className="mb-1.5">
                      <p>
                        &#9745; <strong>NOMOR : {p.nomorSpd}</strong>
                      </p>
                      <p className="pl-5">
                        Tanggal : {pkg.tglTtd} &nbsp;&nbsp; a.n.{' '}
                        <strong>{asn.nama}</strong>
                      </p>
                    </div>
                  );
                })}
              </td>
            </tr>
            <tr>
              <td className="font-bold align-top py-1">2.</td>
              <td className="font-bold align-top py-1">Maksud Perjalanan</td>
              <td className="align-top py-1">:</td>
              <td className="py-1">{pkg.maksud}</td>
            </tr>
            <tr>
              <td className="font-bold align-top py-1">3.</td>
              <td className="font-bold align-top py-1">Tempat Tujuan</td>
              <td className="align-top py-1">:</td>
              <td className="py-1 font-bold">
                {pkg.tujuanList.map((t) => t.desa).join(', ')}
              </td>
            </tr>
            <tr>
              <td className="font-bold align-top py-1">4.</td>
              <td className="font-bold align-top py-1">
                Lama Perjalanan
                <br />
                <span className="font-normal pl-3">a. Tanggal Berangkat</span>
                <br />
                <span className="font-normal pl-3">b. Tanggal Tiba</span>
              </td>
              <td className="align-top py-1">
                :<br />:<br />:
              </td>
              <td className="py-1">
                {pkg.lamaHari} Hari
                <br />
                {pkg.tglBerangkat}
                <br />
                {pkg.tglKembali}
              </td>
            </tr>
            <tr>
              <td className="font-bold align-top py-1">5.</td>
              <td className="font-bold align-top py-1">
                Hasil Perjalanan Dinas
              </td>
              <td className="align-top py-1">:</td>
              <td className="py-1 whitespace-pre-line text-justify">{hasil}</td>
            </tr>
            <tr>
              <td className="font-bold align-top py-1">6.</td>
              <td className="font-bold align-top py-1">Usul / Saran</td>
              <td className="align-top py-1">:</td>
              <td className="py-1 whitespace-pre-line">{usul}</td>
            </tr>
          </tbody>
        </table>

        <p className="mt-4 mb-4">
          Demikian laporan ini dibuat untuk dipergunakan sebagaimana mestinya.
        </p>

        <div className="flex justify-end mb-2">
          <div className="w-72">
            <p>
              {pkg.tempatBerangkat}, {pkg.tglKembali}
            </p>
            <p className="font-bold">Yang melaksanakan tugas,</p>
          </div>
        </div>

        <table className="w-full max-w-xl ml-auto mb-8">
          <tbody>
            {pkg.petugas.map((p, idx) => {
              const asn = getASNByNo(asnDatabase, p.asnNo);
              return (
                <tr key={p.nomorSpd}>
                  <td className="py-2 w-8">{idx + 1}.</td>
                  <td className="py-2">
                    <strong>{asn.nama}</strong>
                    <br />
                    NIP. {asn.nip}
                  </td>
                  <td className="py-2 w-48 border-b border-dotted border-black text-right text-[11px] text-slate-400">
                    ({idx + 1}) ..........................
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Lampiran Halaman 13 PDF: Data Visual Lapangan */}
        <div className="pt-5 border-t-2 border-black">
          <h4 className="font-bold uppercase text-center underline mb-2">
            DATA VISUAL / DOKUMENTASI LAPANGAN
          </h4>
          <p className="text-center text-xs mb-4">{pkg.maksud}</p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {visualDocs.map((v, i) => (
              <div
                key={i}
                className="border border-black rounded overflow-hidden relative group"
              >
                {v.imageUrl ? (
                  <div className="h-44 relative bg-slate-900">
                    <img
                      src={v.imageUrl}
                      alt={v.caption}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-2.5 flex flex-col justify-between text-white">
                      <div className="flex justify-between items-start text-[10px] font-sans">
                        <span className="bg-black/60 px-2 py-0.5 rounded font-bold">
                          FOTO #{i + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveVisual(i)}
                          className="no-print bg-rose-600 hover:bg-rose-700 text-white p-1 rounded cursor-pointer"
                          title="Hapus Foto"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="text-[10px] font-sans">
                        <p className="font-bold leading-tight mb-0.5">
                          {v.caption}
                        </p>
                        <p className="font-mono text-amber-300">
                          {v.timestamp} · {v.coords}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`h-44 bg-gradient-to-br ${v.color} text-white p-3 flex flex-col justify-between relative`}
                  >
                    <div className="flex justify-between items-start text-[10px] font-sans">
                      <span className="bg-black/50 px-2 py-0.5 rounded font-bold">
                        FOTO LAPANGAN #{i + 1}
                      </span>
                      <span className="bg-amber-400 text-black px-2 py-0.5 rounded font-bold">
                        GPS TERVERIFIKASI
                      </span>
                    </div>
                    <div className="text-center my-auto px-1">
                      <Compass className="w-7 h-7 text-amber-300/90 mx-auto mb-1" />
                      <p className="text-xs font-sans font-bold leading-snug">
                        {v.caption}
                      </p>
                    </div>
                    <div className="bg-black/60 px-2 py-1 rounded text-[10px] font-mono w-fit">
                      {v.timestamp}
                      <br />
                      {v.coords}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
