import React from 'react';
import { Printer, FilePenLine } from 'lucide-react';
import { ASNEmployee, SPTPackage } from '../types';
import { formatRp, getASNByNo, terbilang } from '../utils/formatters';

interface KwitansiViewProps {
  pkg: SPTPackage;
  asnDatabase: ASNEmployee[];
  onEditPackage: (pkg: SPTPackage) => void;
}

export const KwitansiView: React.FC<KwitansiViewProps> = ({
  pkg,
  asnDatabase,
  onEditPackage,
}) => {
  const firstAsn = getASNByNo(asnDatabase, pkg.petugas[0]?.asnNo || 1);
  const grandTotal = pkg.petugas.reduce((acc, p) => acc + p.bruto, 0);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-base font-extrabold text-[#0F294A]">
            Tanda Bukti Pembayaran (Kwitansi Perjalanan Dinas)
          </h2>
          <p className="text-xs text-slate-500">
            Tersinkron otomatis dengan {pkg.petugas.length} personel SPD, {pkg.lamaHari} hari dinas, dan Kode Rekening {pkg.kodeRekening}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onEditPackage(pkg)}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F294A] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <FilePenLine className="w-3.5 h-3.5" />
            <span>Edit Isian SPT</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Kwitansi Resmi</span>
          </button>
        </div>
      </div>

      <div className="official-paper print-container max-w-5xl mx-auto p-8 sm:p-10 rounded-2xl shadow-lg border border-slate-300 text-[12px] leading-snug">
        <div className="flex justify-between items-start border-b-2 border-black pb-2 mb-3">
          <div>
            <p className="font-bold text-sm uppercase">
              PEMERINTAH KABUPATEN NAGEKEO
            </p>
            <p className="font-extrabold text-base uppercase underline">
              TANDA BUKTI PEMBAYARAN
            </p>
            <p className="text-xs">
              NOMOR BUKTI : ......... / TBP-DPUPR / {pkg.indeksBulan} /{' '}
              {pkg.indeksTahun}
            </p>
          </div>
          <div className="text-right text-[11px]">
            <p>Lembaran Asli</p>
            <p>Salinan 1 & 2</p>
          </div>
        </div>

        <table className="w-full mb-3 text-xs">
          <tbody>
            <tr>
              <td className="w-48 py-0.5">a. Bendahara Pengeluaran</td>
              <td className="w-3">:</td>
              <td className="font-bold">
                DINAS PEKERJAAN UMUM DAN PENATAAN RUANG KABUPATEN NAGEKEO
              </td>
            </tr>
            <tr>
              <td className="py-0.5">b. Telah Mengeluarkan Uang Sebesar</td>
              <td>:</td>
              <td className="font-extrabold text-sm tabular-nums">
                Rp {formatRp(grandTotal)}{' '}
                <span className="font-normal italic text-xs ml-2">
                  ({terbilang(grandTotal)})
                </span>
              </td>
            </tr>
            <tr>
              <td className="py-0.5">c. Kepada Nama / Alamat</td>
              <td>:</td>
              <td>
                <strong>
                  {firstAsn.nama}
                  {pkg.petugas.length > 1 ? ' dkk' : ''}
                </strong>{' '}
                — {pkg.tempatBerangkat}
              </td>
            </tr>
            <tr>
              <td className="py-0.5 align-top">d. Sebagai Pembayaran</td>
              <td className="align-top">:</td>
              <td>
                Perjalanan Dinas Bidang <strong>{pkg.bidang}</strong>.{' '}
                {pkg.maksud} di{' '}
                <strong>{pkg.tujuanList.map((t) => t.desa).join(', ')}</strong>,
                a.n.{' '}
                <strong>
                  {firstAsn.nama}
                  {pkg.petugas.length > 1 ? ` dkk (${pkg.petugas.length} Org)` : ''}
                </strong>
                , sesuai SPT dan SPPD terlampir pada tanggal {pkg.tglBerangkat}{' '}
                s/d {pkg.tglKembali}, Sumber Dana: {pkg.sumberDana} (Kode RUP:{' '}
                {pkg.kodeRup || '-'}).
              </td>
            </tr>
          </tbody>
        </table>

        <table className="official-table text-[11px] mb-4">
          <thead>
            <tr className="bg-slate-100 text-center font-bold">
              <th>NO</th>
              <th>KODE REKENING</th>
              <th>NAMA</th>
              <th>PANGKAT/GOL</th>
              <th>NOMOR SPD & SPT</th>
              <th>JML HARI</th>
              <th>BIAYA / HARI (Rp)</th>
              <th>TRANSPORT PP (Rp)</th>
              <th>TOTAL JML (Rp)</th>
              <th>TANDA TANGAN</th>
            </tr>
          </thead>
          <tbody>
            {pkg.petugas.map((p, idx) => {
              const asn = getASNByNo(asnDatabase, p.asnNo);
              return (
                <tr key={p.nomorSpd}>
                  <td className="text-center">{idx + 1}.</td>
                  <td className="font-mono text-[10px]">
                    {idx === 0 ? pkg.kodeRekening : ''}
                  </td>
                  <td className="font-bold">{asn.nama}</td>
                  <td>{asn.pangkat}</td>
                  <td className="font-mono text-[10px]">
                    SPD: {p.nomorSpd}
                    <br />
                    SPT: {pkg.nomorSpt}
                  </td>
                  <td className="text-center tabular-nums">{pkg.lamaHari}</td>
                  <td className="text-right tabular-nums">
                    Rp {formatRp(pkg.biayaPerHari)}
                  </td>
                  <td className="text-right tabular-nums">
                    Rp {formatRp(pkg.transportPP)}
                  </td>
                  <td className="text-right font-bold tabular-nums">
                    Rp {formatRp(p.bruto)}
                  </td>
                  <td className="w-24 text-[10px] text-slate-400">
                    {idx + 1}...........
                  </td>
                </tr>
              );
            })}
            <tr className="font-bold bg-slate-50">
              <td colSpan={8} className="text-right uppercase">
                Jumlah Total Pengeluaran
              </td>
              <td className="text-right tabular-nums">
                Rp {formatRp(grandTotal)}
              </td>
              <td />
            </tr>
          </tbody>
        </table>

        <div className="grid grid-cols-2 gap-8 mt-6 text-xs">
          <div className="text-center">
            <p>Mengetahui / Menyetujui,</p>
            <p className="font-bold">Pengguna Anggaran,</p>
            <div className="h-16" />
            <p className="font-bold underline">SYARIFUDIN IBRAHIM, ST</p>
            <p>Nip. 19681102 199703 1 008</p>
          </div>
          <div className="text-center">
            <p>
              {pkg.tempatBerangkat}, {pkg.tglKembali}
            </p>
            <p className="font-bold">Bendahara Pengeluaran,</p>
            <div className="h-16" />
            <p className="font-bold underline">FLORENTINA WONGA</p>
            <p>Nip. 19780822 200312 2 006</p>
          </div>
        </div>
      </div>
    </div>
  );
};
