import React, { useState, useEffect } from 'react';
import { FileText, UserCheck, Stamp, Printer, Layers } from 'lucide-react';
import {
  ActiveMenuTab,
  ASNEmployee,
  DocPreviewMode,
  PetugasSPPD,
  SPTPackage,
} from '../types';
import { getASNByNo, terbilangAngka } from '../utils/formatters';
import { OfficialKopSurat } from './OfficialKopSurat';
import { RekapSourceBar } from './RekapSourceBar';

interface OfficialDocumentsViewProps {
  pkg: SPTPackage;
  sptPackages: SPTPackage[];
  asnDatabase: ASNEmployee[];
  onSelectPackage: (id: string) => void;
  onEditPackage: (pkg: SPTPackage) => void;
  onSwitchTab: (tab: ActiveMenuTab) => void;
}

export const OfficialDocumentsView: React.FC<OfficialDocumentsViewProps> = ({
  pkg,
  sptPackages,
  asnDatabase,
  onSelectPackage,
  onEditPackage,
  onSwitchTab,
}) => {
  const [docMode, setDocMode] = useState<DocPreviewMode>('spt');
  const [selectedPersonIdx, setSelectedPersonIdx] = useState<number>(0);
  const [showAllSpd, setShowAllSpd] = useState<boolean>(false);

  useEffect(() => {
    setSelectedPersonIdx(0);
  }, [pkg.id]);

  const currentPetugas = pkg.petugas[selectedPersonIdx] || pkg.petugas[0];

  const isSekdis = pkg.pejabatTtdKode === '2';
  const jabatanTtd = isSekdis
    ? 'a.n. Kepala Dinas Pekerjaan Umum dan Penataan Ruang\nSekretaris Dinas,'
    : 'Kepala Dinas Pekerjaan Umum\ndan Penataan Ruang Kab. Nagekeo,';
  const namaTtd = isSekdis ? 'ANSELMUS MERE, SE' : 'SYARIFUDIN IBRAHIM, ST';
  const pangkatTtd = isSekdis ? 'Pembina - IV/b' : 'Pembina Utama Muda - IV/c';
  const nipTtd = isSekdis
    ? 'Nip. 19740413 200901 1 007'
    : 'Nip. 19681102 199703 1 008';

  const lamaTerbilang = terbilangAngka(pkg.lamaHari);

  const renderSingleSPD = (petugas: PetugasSPPD, idx: number, totalCount: number) => {
    const asn = getASNByNo(asnDatabase, petugas.asnNo);
    return (
      <div
        key={petugas.nomorSpd}
        className={
          idx > 0 ? 'pt-8 mt-8 border-t-2 border-dashed border-slate-300 print:border-0 print:pt-0 print:mt-0 print:break-before-page' : ''
        }
      >
        {idx > 0 && <OfficialKopSurat />}

        <div className="flex justify-end mb-3 text-xs">
          <table>
            <tbody>
              <tr>
                <td className="w-24">Lembar Ke</td>
                <td>: {idx + 1} (dari {totalCount})</td>
              </tr>
              <tr>
                <td>Kode No.</td>
                <td>: {pkg.kodeKlasifikasi}</td>
              </tr>
              <tr>
                <td>Nomor</td>
                <td className="font-bold">: {petugas.nomorSpd}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="text-center mb-4">
          <h3 className="text-base font-bold underline uppercase tracking-wider">
            SURAT PERJALANAN DINAS (SPD)
          </h3>
          <p className="font-bold">NOMOR : {petugas.nomorSpd}</p>
        </div>

        <table className="official-table text-[12px]">
          <tbody>
            <tr>
              <td className="w-8 text-center">1.</td>
              <td className="w-5/12">Pejabat Pemberi Tugas</td>
              <td>Pengguna Anggaran</td>
            </tr>
            <tr>
              <td className="text-center">2.</td>
              <td>Nama / NIP Pegawai yang diperintahkan</td>
              <td>
                <strong>{asn.nama}</strong>
                <br />
                NIP. {asn.nip}
              </td>
            </tr>
            <tr>
              <td className="text-center">3.</td>
              <td>
                a. Pangkat dan Golongan
                <br />
                b. Jabatan / Instansi
                <br />
                c. Tingkat menurut perjalanan dinas
              </td>
              <td>
                a. {asn.pangkat}
                <br />
                b. {asn.jabatan}
                <br />
                c. <strong>{asn.tingkat}</strong>
              </td>
            </tr>
            <tr>
              <td className="text-center">4.</td>
              <td>Maksud perjalanan dinas</td>
              <td>{pkg.maksud}</td>
            </tr>
            <tr>
              <td className="text-center">5.</td>
              <td>Alat angkut yang dipergunakan</td>
              <td>{pkg.alatAngkut}</td>
            </tr>
            <tr>
              <td className="text-center">6.</td>
              <td>
                a. Tempat berangkat
                <br />
                b. Tempat tujuan
              </td>
              <td>
                a. {pkg.tempatBerangkat}
                <br />
                b. <strong>{pkg.tujuanList.map((t) => t.desa).join(', ')}</strong>
              </td>
            </tr>
            <tr>
              <td className="text-center">7.</td>
              <td>
                a. Lamanya perjalanan dinas
                <br />
                b. Tanggal berangkat
                <br />
                c. Tanggal harus kembali
              </td>
              <td>
                a. {pkg.lamaHari} ({lamaTerbilang}) Hari
                <br />
                b. {pkg.tglBerangkat}
                <br />
                c. {pkg.tglKembali}
              </td>
            </tr>
            <tr>
              <td className="text-center">8.</td>
              <td>Pengikut : Nama</td>
              <td>
                Tanggal Lahir / Keterangan :
                <br />
                1. -
                <br />
                2. -
              </td>
            </tr>
            <tr>
              <td className="text-center">9.</td>
              <td>
                Pembebanan Anggaran
                <br />
                a. Instansi
                <br />
                b. Mata Anggaran / Kode Rekening
              </td>
              <td>
                <br />
                a. DPA Dinas Pekerjaan Umum Dan Penataan Ruang ({pkg.bidang})
                <br />
                b. <strong>{pkg.kodeRekening}</strong>
              </td>
            </tr>
            <tr>
              <td className="text-center">10.</td>
              <td>Keterangan lain-lain</td>
              <td>
                Sumber Dana: {pkg.sumberDana} · Kode RUP: {pkg.kodeRup || '-'} · Ref SPT:{' '}
                {pkg.nomorSpt}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="mt-8 flex justify-end">
          <div className="w-72 text-left">
            <p>Ditetapkan di : {pkg.tempatBerangkat}</p>
            <p className="border-b border-black pb-1 mb-2">
              Pada Tanggal : {pkg.tglTtd}
            </p>
            <p className="font-bold leading-snug whitespace-pre-line">
              {jabatanTtd}
            </p>
            <div className="h-16" />
            <p className="font-bold underline uppercase">{namaTtd}</p>
            <p>{pangkatTtd}</p>
            <p>{nipTtd}</p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <RekapSourceBar
        activeTab="dokumen-spt"
        sptPackages={sptPackages}
        activePackage={pkg}
        onSelectPackage={onSelectPackage}
        onEditPackage={onEditPackage}
        onSwitchTab={onSwitchTab}
      />

      {/* Toolbar Kontrol Dokumen */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setDocMode('spt')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              docMode === 'spt'
                ? 'bg-[#0F294A] text-white shadow'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileText
              className={`w-3.5 h-3.5 ${
                docMode === 'spt' ? 'text-amber-400' : 'text-slate-600'
              }`}
            />
            <span>Surat Perintah Tugas (SPT Kolektif)</span>
          </button>

          <button
            type="button"
            onClick={() => setDocMode('spd')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              docMode === 'spd'
                ? 'bg-[#0F294A] text-white shadow'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <UserCheck
              className={`w-3.5 h-3.5 ${
                docMode === 'spd' ? 'text-amber-400' : 'text-blue-600'
              }`}
            />
            <span>Surat Perjalanan Dinas (SPD · {pkg.petugas.length} Org)</span>
          </button>

          <button
            type="button"
            onClick={() => setDocMode('visum')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              docMode === 'visum'
                ? 'bg-[#0F294A] text-white shadow'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Stamp
              className={`w-3.5 h-3.5 ${
                docMode === 'visum' ? 'text-amber-400' : 'text-emerald-600'
              }`}
            />
            <span>Lembar Belakang / Visum Tujuan</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {docMode === 'spd' && (
            <>
              <button
                type="button"
                onClick={() => setShowAllSpd((prev) => !prev)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer ${
                  showAllSpd
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>
                  {showAllSpd
                    ? `Menampilkan Semua (${pkg.petugas.length} SPD)`
                    : `Tampilkan Semua (${pkg.petugas.length} SPD)`}
                </span>
              </button>

              {!showAllSpd && (
                <select
                  value={selectedPersonIdx}
                  onChange={(e) => setSelectedPersonIdx(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold text-[#0F294A] bg-white"
                >
                  {pkg.petugas.map((p, idx) => {
                    const asn = getASNByNo(asnDatabase, p.asnNo);
                    return (
                      <option key={p.nomorSpd} value={idx}>
                        SPD #{idx + 1}: {asn.nama} ({p.nomorSpd})
                      </option>
                    );
                  })}
                </select>
              )}
            </>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#0F294A] text-xs font-extrabold shadow flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak A4 Portrait</span>
          </button>
        </div>
      </div>

      {/* Kanvas Kertas Resmi Dinas (A4 Portrait) */}
      <div className="official-paper official-paper-portrait print-container mx-auto p-6 sm:p-10 rounded-2xl shadow-lg border border-slate-300 text-[12.5px] leading-relaxed">
        {docMode !== 'visum' && <OfficialKopSurat />}

        {/* MODE 1: SPT KOLEKTIF */}
        {docMode === 'spt' && (
          <div>
            <div className="text-center mb-5">
              <h3 className="text-base font-bold underline uppercase tracking-wider">
                SURAT PERINTAH TUGAS (SPT)
              </h3>
              <p className="font-bold">Nomor: {pkg.nomorSpt}</p>
            </div>

            <table className="w-full mb-4">
              <tbody>
                <tr>
                  <td className="w-48 font-bold align-top py-1">
                    1. Pejabat Pemberi Tugas
                  </td>
                  <td className="w-4 align-top py-1">:</td>
                  <td className="py-1 font-bold">Pengguna Anggaran</td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1">2. Penerima Tugas</td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1">
                    <table className="w-full">
                      <tbody>
                        {pkg.petugas.map((p, idx) => {
                          const asn = getASNByNo(asnDatabase, p.asnNo);
                          return (
                            <React.Fragment key={p.nomorSpd}>
                              <tr>
                                <td className="w-8 font-bold align-top">
                                  {idx + 1}).
                                </td>
                                <td className="w-20 align-top">Nama</td>
                                <td className="w-4 align-top">:</td>
                                <td className="font-bold align-top">{asn.nama}</td>
                              </tr>
                              <tr>
                                <td />
                                <td className="align-top">NIP.</td>
                                <td className="align-top">:</td>
                                <td className="align-top">{asn.nip}</td>
                              </tr>
                              <tr>
                                <td />
                                <td className="pb-2 align-top">Jabatan</td>
                                <td className="pb-2 align-top">:</td>
                                <td className="pb-2 align-top">
                                  {asn.jabatan}
                                </td>
                              </tr>
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1">
                    3. Maksud Perjalanan Dinas
                  </td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1">{pkg.maksud}</td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1">
                    4. Alat Angkut yang Digunakan
                  </td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1">{pkg.alatAngkut}</td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1">
                    5. a. Tempat Berangkat
                  </td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1">{pkg.tempatBerangkat}</td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1 pl-4">
                    b. Tempat Tujuan
                  </td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1 font-bold">
                    {pkg.tujuanList.map((t) => t.desa).join('; ')}
                  </td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1">
                    6. Lamanya Perjalanan Dinas
                  </td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1">
                    {pkg.lamaHari} ({lamaTerbilang}) Hari
                  </td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1 pl-4">
                    a. Tanggal Berangkat
                  </td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1">{pkg.tglBerangkat}</td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1 pl-4">
                    b. Tanggal Harus Kembali
                  </td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1">{pkg.tglKembali}</td>
                </tr>
                <tr>
                  <td className="font-bold align-top py-1">
                    7. Pembebanan Anggaran
                  </td>
                  <td className="align-top py-1">:</td>
                  <td className="py-1">
                    Bidang {pkg.bidang} · Kode Rek.{' '}
                    <span className="font-mono">{pkg.kodeRekening}</span>
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="mt-8 flex justify-end">
              <div className="w-72 text-left">
                <p>Ditetapkan di : {pkg.tempatBerangkat}</p>
                <p className="border-b border-black pb-1 mb-2">
                  Pada Tanggal : {pkg.tglTtd}
                </p>
                <p className="font-bold leading-snug whitespace-pre-line">
                  {jabatanTtd}
                </p>
                <div className="h-16 flex items-center">
                  <span className="text-[10px] italic text-slate-400 border border-dashed border-slate-300 px-2 py-1 rounded">
                    [Stempel & TTD Dinas PUPR Nagekeo]
                  </span>
                </div>
                <p className="font-bold underline uppercase">{namaTtd}</p>
                <p>{pangkatTtd}</p>
                <p>{nipTtd}</p>
              </div>
            </div>
          </div>
        )}

        {/* MODE 2: SPD INDIVIDUAL (1 ORANG ATAU SEMUA 1..N ORANG) */}
        {docMode === 'spd' &&
          (showAllSpd
            ? pkg.petugas.map((p, idx) =>
                renderSingleSPD(p, idx, pkg.petugas.length)
              )
            : currentPetugas &&
              renderSingleSPD(
                currentPetugas,
                selectedPersonIdx,
                pkg.petugas.length
              ))}

        {/* MODE 3: LEMBAR BELAKANG / VISUM */}
        {docMode === 'visum' && (
          <div>
            <div className="text-center mb-4">
              <h3 className="text-sm font-bold uppercase underline">
                LEMBAR BELAKANG SPD (VISUM PENGESAHAN PEJABAT TUJUAN)
              </h3>
              <p className="text-xs">
                Lampiran SPT Nomor: {pkg.nomorSpt} ({pkg.petugas.length} Lembar SPD)
              </p>
            </div>

            <table className="official-table text-[12px]">
              <tbody>
                <tr>
                  <td className="w-1/2 p-3" />
                  <td className="w-1/2 p-3">
                    <p>
                      <strong>I. Berangkat dari</strong> : {pkg.tempatBerangkat}
                    </p>
                    <p>
                      <strong>Ke</strong> : {pkg.tujuanList[0]?.desa || '-'}
                    </p>
                    <p>
                      <strong>Pada Tanggal</strong> : {pkg.tglBerangkat}
                    </p>
                    <p className="mt-1 font-bold whitespace-pre-line leading-snug">
                      {jabatanTtd}
                    </p>
                    <div className="h-14" />
                    <p className="font-bold underline">{namaTtd}</p>
                    <p>{pangkatTtd}</p>
                    <p>{nipTtd}</p>
                  </td>
                </tr>

                {pkg.tujuanList.map((t, i) => (
                  <tr key={i}>
                    <td className="w-1/2 p-3">
                      <p>
                        <strong>
                          {i === 0 ? 'II.' : i === 1 ? 'III.' : 'IV.'} Tiba di
                        </strong>{' '}
                        : {t.desa}
                      </p>
                      <p>
                        <strong>Pada Tanggal</strong> : {pkg.tglBerangkat}
                      </p>
                      <p className="mt-1 font-bold">{t.jabatanPejabat},</p>
                      <div className="h-14" />
                      <p className="font-bold underline">{t.namaPejabat}</p>
                      <p>NIP. {t.nipPejabat}</p>
                    </td>
                    <td className="w-1/2 p-3">
                      <p>
                        <strong>Berangkat dari</strong> : {t.desa}
                      </p>
                      <p>
                        <strong>Ke</strong> :{' '}
                        {pkg.tujuanList[i + 1]
                          ? pkg.tujuanList[i + 1].desa
                          : pkg.tempatBerangkat}
                      </p>
                      <p>
                        <strong>Pada Tanggal</strong> : {pkg.tglKembali}
                      </p>
                      <p className="mt-1 font-bold">{t.jabatanPejabat},</p>
                      <div className="h-12" />
                      <p className="font-bold underline">{t.namaPejabat}</p>
                      <p>NIP. {t.nipPejabat}</p>
                    </td>
                  </tr>
                ))}

                <tr>
                  <td className="p-3">
                    <p>
                      <strong>V. Tiba kembali di</strong> :{' '}
                      {pkg.tempatBerangkat}
                    </p>
                    <p>
                      <strong>Pada Tanggal</strong> : {pkg.tglKembali}
                    </p>
                    <p className="mt-1 font-bold">
                      Pejabat Pembuat Komitmen / PA,
                    </p>
                    <div className="h-14" />
                    <p className="font-bold underline">SYARIFUDIN IBRAHIM, ST</p>
                    <p>Nip. 19681102 199703 1 008</p>
                  </td>
                  <td className="p-3">
                    <p className="text-[11px] italic">
                      Telah diperiksa, dengan keterangan bahwa perjalanan tersebut di atas benar dilakukan atas perintahnya dan semata-mata untuk kepentingan jabatan dalam waktu yang sesingkat-singkatnya.
                    </p>
                    <p className="mt-2 font-bold">Pengguna Anggaran,</p>
                    <div className="h-12" />
                    <p className="font-bold underline">SYARIFUDIN IBRAHIM, ST</p>
                    <p>Nip. 19681102 199703 1 008</p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
