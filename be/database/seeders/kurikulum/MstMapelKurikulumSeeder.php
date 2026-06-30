<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\Kurikulum\MstMapel;

class MstMapelKurikulumSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $tsvData = <<<'TSV'
MP001	15	1	1	15	UMUM	Pendidikan Agama dan Budi Pekerti	3.0	108.0	E	0	1
MP002	15	1	1	16	UMUM	Pendidikan Pancasila	2.0	72.0	E	0	1
MP003	15	1	1	15	UMUM	Bahasa Indonesia	4.0	144.0	E	0	1
MP004	15	1	1	16	UMUM	Pend. Jasmani, OR & Kesehatan	3.0	108.0	E	0	1
MP005	15	1	1	15	UMUM	Sejarah Indonesia	2.0	72.0	E	0	1
MP006	15	1	1	16	UMUM	Seni	3.0	108.0	E	0	1
MP007	15	1	1	15	UMUM	Muatan Lokal Bahasa Jawa	2.0	72.0	E	0	1
MP008	15	1	1	16	KEJURUAN	Matematika	4.0	144.0	E	0	1
MP009	15	1	1	15	KEJURUAN	Bahasa Inggris	4.0	144.0	E	0	1
MP010	15	1	1	16	KEJURUAN	Informatika	2.0	72.0	E	0	1
MP011	15	1	1	15	KEJURUAN	Coding dan Artificial Intelligence	2.0	72.0	E	0	1
MP012	15	1	1	16	KEJURUAN	Projek IPA dan Sosial	4.0	144.0	E	0	1
MP013	15	1	1	15	KEJURUAN	Dasar-Dasar Perhotelan	12.0	432.0	E	0	1
MP014	15	1	1	16	UMUM	Pendidikan Agama dan Budi Pekerti	3.0	108.0	E	0	1
MP015	15	1	1	15	UMUM	Pendidikan Pancasila	2.0	72.0	E	0	1
MP016	15	1	1	16	UMUM	Bahasa Indonesia	4.0	144.0	E	0	1
MP017	15	1	1	15	UMUM	Pend. Jasmani, OR & Kesehatan	3.0	108.0	E	0	1
MP018	15	1	1	16	UMUM	Sejarah Indonesia	2.0	72.0	E	0	1
MP019	15	1	1	15	UMUM	Seni	3.0	108.0	E	0	1
MP020	15	1	1	16	UMUM	Muatan Lokal Bahasa Jawa	2.0	72.0	E	0	1
MP021	15	1	1	15	KEJURUAN	Matematika	4.0	144.0	E	0	1
MP022	15	1	1	16	KEJURUAN	Bahasa Inggris	4.0	144.0	E	0	1
MP023	15	1	1	15	KEJURUAN	Informatika	2.0	72.0	E	0	1
MP024	15	1	1	16	KEJURUAN	Coding dan Artificial Intelligence	2.0	72.0	E	0	1
MP025	15	1	1	15	KEJURUAN	Projek IPA dan Sosial	4.0	144.0	E	0	1
MP026	15	1	1	16	KEJURUAN	Dasar-Dasar Perhotelan	12.0	432.0	E	0	1
MP027	15	2	2	15	UMUM	Pendidikan Agama dan Budi Pekerti	3.0	108.0	E	0	1
MP028	15	2	2	16	UMUM	Pendidikan Pancasila	2.0	72.0	E	0	1
MP029	15	2	2	15	UMUM	Bahasa Indonesia	4.0	144.0	E	0	1
MP030	15	2	2	16	UMUM	Pend. Jasmani, OR & Kesehatan	3.0	108.0	E	0	1
MP031	15	2	2	15	UMUM	Sejarah Indonesia	2.0	72.0	E	0	1
MP032	15	2	2	16	UMUM	Seni	3.0	108.0	E	0	1
MP033	15	2	2	15	UMUM	Muatan Lokal Bahasa Jawa	2.0	72.0	E	0	1
MP034	15	2	2	16	KEJURUAN	Matematika	4.0	144.0	E	0	1
MP035	15	2	2	15	KEJURUAN	Bahasa Inggris	4.0	144.0	E	0	1
MP036	15	2	2	16	KEJURUAN	Informatika	2.0	72.0	E	0	1
MP037	15	2	2	15	KEJURUAN	Coding dan Artificial Intelligence	2.0	72.0	E	0	1
MP038	15	2	2	16	KEJURUAN	Projek IPA dan Sosial	4.0	144.0	E	0	1
MP039	15	2	2	15	KEJURUAN	Dasar-Dasar Kuliner	12.0	432.0	E	0	1
MP040	15	2	2	16	UMUM	Pendidikan Agama dan Budi Pekerti	3.0	108.0	E	0	1
MP041	15	2	2	15	UMUM	Pendidikan Pancasila	2.0	72.0	E	0	1
MP042	15	2	2	16	UMUM	Bahasa Indonesia	4.0	144.0	E	0	1
MP043	15	2	2	15	UMUM	Pend. Jasmani, OR & Kesehatan	3.0	108.0	E	0	1
MP044	15	2	2	16	UMUM	Sejarah Indonesia	2.0	72.0	E	0	1
MP045	15	2	2	15	UMUM	Seni	3.0	108.0	E	0	1
MP046	15	2	2	16	UMUM	Muatan Lokal Bahasa Jawa	2.0	72.0	E	0	1
MP047	15	2	2	15	KEJURUAN	Matematika	4.0	144.0	E	0	1
MP048	15	2	2	16	KEJURUAN	Bahasa Inggris	4.0	144.0	E	0	1
MP049	15	2	2	15	KEJURUAN	Informatika	2.0	72.0	E	0	1
MP050	15	2	2	16	KEJURUAN	Coding dan Artificial Intelligence	2.0	72.0	E	0	1
MP051	15	2	2	15	KEJURUAN	Projek IPA dan Sosial	4.0	144.0	E	0	1
MP052	15	2	2	16	KEJURUAN	Dasar-Dasar Kuliner	12.0	432.0	E	0	1
MP053	15	3	3	15	UMUM	Pendidikan Agama dan Budi Pekerti	3.0	108.0	E	0	1
MP054	15	3	3	16	UMUM	Pendidikan Pancasila	2.0	72.0	E	0	1
MP055	15	3	3	15	UMUM	Bahasa Indonesia	4.0	144.0	E	0	1
MP056	15	3	3	16	UMUM	Pend. Jasmani, OR & Kesehatan	3.0	108.0	E	0	1
MP057	15	3	3	15	UMUM	Sejarah Indonesia	2.0	72.0	E	0	1
MP058	15	3	3	16	UMUM	Seni	3.0	108.0	E	0	1
MP059	15	3	3	15	UMUM	Muatan Lokal Bahasa Jawa	2.0	72.0	E	0	1
MP060	15	3	3	16	KEJURUAN	Matematika	4.0	144.0	E	0	1
MP061	15	3	3	15	KEJURUAN	Bahasa Inggris	4.0	144.0	E	0	1
MP062	15	3	3	16	KEJURUAN	Informatika	2.0	72.0	E	0	1
MP063	15	3	3	15	KEJURUAN	Coding dan Artificial Intelligence	2.0	72.0	E	0	1
MP064	15	3	3	16	KEJURUAN	Projek IPA dan Sosial	4.0	144.0	E	0	1
MP065	15	3	3	15	KEJURUAN	Kejuruan (Dasar-Dasar Busana)	12.0	432.0	E	0	1
MP066	15	3	3	16	UMUM	Pendidikan Agama dan Budi Pekerti	3.0	108.0	E	0	1
MP067	15	3	3	15	UMUM	Pendidikan Pancasila	2.0	72.0	E	0	1
MP068	15	3	3	16	UMUM	Bahasa Indonesia	4.0	144.0	E	0	1
MP069	15	3	3	15	UMUM	Pend. Jasmani, OR & Kesehatan	3.0	108.0	E	0	1
MP070	15	3	3	16	UMUM	Sejarah Indonesia	2.0	72.0	E	0	1
MP071	15	3	3	15	UMUM	Seni	3.0	108.0	E	0	1
MP072	15	3	3	16	UMUM	Muatan Lokal Bahasa Jawa	2.0	72.0	E	0	1
MP073	15	3	3	15	KEJURUAN	Matematika	4.0	144.0	E	0	1
MP074	15	3	3	16	KEJURUAN	Bahasa Inggris	4.0	144.0	E	0	1
MP075	15	3	3	15	KEJURUAN	Informatika	2.0	72.0	E	0	1
MP076	15	3	3	16	KEJURUAN	Coding dan Artificial Intelligence	2.0	72.0	E	0	1
MP077	15	3	3	15	KEJURUAN	Projek IPA dan Sosial	4.0	144.0	E	0	1
MP078	15	3	3	16	KEJURUAN	Kejuruan (Dasar-Dasar Busana)	12.0	432.0	E	0	1
MP079	15	1	1	15	UMUM	Pendidikan Agama dan Budi Pekerti	3.0	108.0	F	0	2
MP080	15	1	1	16	UMUM	Pendidikan Pancasila	2.0	72.0	F	0	2
MP081	15	1	1	15	UMUM	Bahasa Indonesia	3.0	108.0	F	0	2
MP082	15	1	1	16	UMUM	Pend. Jasmani, OR & Kesehatan	2.0	72.0	F	0	2
MP083	15	1	1	15	UMUM	Sejarah Indonesia	2.0	72.0	F	0	2
MP084	15	1	1	16	UMUM	Muatan Lokal Bahasa Jawa	2.0	72.0	F	0	2
MP085	15	1	1	15	KEJURUAN	Matematika	3.0	108.0	F	0	2
MP086	15	1	1	16	KEJURUAN	Bahasa Inggris	4.0	144.0	F	0	2
MP087	15	1	1	15	KEJURUAN	Front Office	6.0	216.0	F	0	2
MP088	15	1	1	16	KEJURUAN	Housekeeping dan Laundry	6.0	216.0	F	0	2
MP089	15	1	1	15	KEJURUAN	Food and Beverage Service	4.0	144.0	F	0	2
MP090	15	1	1	16	KEJURUAN	Projek Kreatif dan Kewirausahaan	5.0	180.0	F	0	2
MP091	15	1	1	15	KEJURUAN	Pengelolaan Coffee Shop	4.0	144.0	F	0	2
MP092	15	1	1	16	KEJURUAN	Coding dan Artificial Intelligence	2.0	72.0	F	0	2
MP093	15	1	1	15	UMUM	Pendidikan Agama dan Budi Pekerti	3.0	108.0	F	0	2
MP094	15	1	1	16	UMUM	Pendidikan Pancasila	2.0	72.0	F	0	2
MP095	15	1	1	15	UMUM	Bahasa Indonesia	3.0	108.0	F	0	2
MP096	15	1	1	16	UMUM	Pend. Jasmani, OR & Kesehatan	2.0	72.0	F	0	2
MP097	15	1	1	15	UMUM	Sejarah Indonesia	2.0	72.0	F	0	2
MP098	15	1	1	16	UMUM	Muatan Lokal Bahasa Jawa	2.0	72.0	F	0	2
MP099	15	1	1	15	KEJURUAN	Matematika	3.0	108.0	F	0	2
MP100	15	1	1	16	KEJURUAN	Bahasa Inggris	4.0	144.0	F	0	2
MP101	15	1	1	15	KEJURUAN	Front Office	6.0	216.0	F	0	2
MP102	15	1	1	16	KEJURUAN	Housekeeping dan Laundry	6.0	216.0	F	0	2
MP103	15	1	1	15	KEJURUAN	Food and Beverage Service	4.0	144.0	F	0	2
MP104	15	1	1	16	KEJURUAN	Projek Kreatif dan Kewirausahaan	5.0	180.0	F	0	2
MP105	15	1	1	15	KEJURUAN	Pengelolaan Coffee Shop	4.0	144.0	F	0	2
MP106	15	1	1	16	KEJURUAN	Coding dan Artificial Intelligence	2.0	72.0	F	0	2
MP107	15	2	2	15	UMUM	Pendidikan Agama dan Budi Pekerti	3.0	108.0	F	0	2
MP108	15	2	2	16	UMUM	Pendidikan Pancasila	2.0	72.0	F	0	2
MP109	15	2	2	15	UMUM	Bahasa Indonesia	3.0	108.0	F	0	2
MP110	15	2	2	16	UMUM	Pend. Jasmani, OR & Kesehatan	2.0	72.0	F	0	2
MP111	15	2	2	15	UMUM	Sejarah Indonesia	2.0	72.0	F	0	2
MP112	15	2	2	16	UMUM	Muatan Lokal Bahasa Jawa	2.0	72.0	F	0	2
MP113	15	2	2	15	KEJURUAN	Matematika	3.0	108.0	F	0	2
MP114	15	2	2	16	KEJURUAN	Bahasa Inggris	4.0	144.0	F	0	2
MP115	15	2	2	15	KEJURUAN	Pengolahan Penyajian Makanan	6.0	216.0	F	0	2
MP116	15	2	2	16	KEJURUAN	Pembuatan Kue dan Roti	5.0	180.0	F	0	2
MP117	15	2	2	15	KEJURUAN	Pelayanan Makan dan Minum	5.0	180.0	F	0	2
MP118	15	2	2	16	KEJURUAN	Projek Kreatif dan Kewirausahaan	5.0	180.0	F	0	2
MP119	15	2	2	15	KEJURUAN	Coding dan Artificial Intelligence	2.0	72.0	F	0	2
MP120	15	2	2	16	KEJURUAN	Pengelolaan Coffee Shop	4.0	144.0	F	0	2
MP121	15	2	2	15	UMUM	Pendidikan Agama dan Budi Pekerti	3.0	108.0	F	0	2
MP122	15	2	2	16	UMUM	Pendidikan Pancasila	2.0	72.0	F	0	2
MP123	15	2	2	15	UMUM	Bahasa Indonesia	3.0	108.0	F	0	2
MP124	15	2	2	16	UMUM	Pend. Jasmani, OR & Kesehatan	2.0	72.0	F	0	2
MP125	15	2	2	15	UMUM	Sejarah Indonesia	2.0	72.0	F	0	2
MP126	15	2	2	16	UMUM	Muatan Lokal Bahasa Jawa	2.0	72.0	F	0	2
MP127	15	2	2	15	KEJURUAN	Matematika	3.0	108.0	F	0	2
MP128	15	2	2	16	KEJURUAN	Bahasa Inggris	4.0	144.0	F	0	2
MP129	15	2	2	15	KEJURUAN	Pengolahan Penyajian Makanan	6.0	216.0	F	0	2
MP130	15	2	2	16	KEJURUAN	Pembuatan Kue dan Roti	5.0	180.0	F	0	2
MP131	15	2	2	15	KEJURUAN	Pelayanan Makan dan Minum	5.0	180.0	F	0	2
MP132	15	2	2	16	KEJURUAN	Projek Kreatif dan Kewirausahaan	5.0	180.0	F	0	2
MP133	15	2	2	15	KEJURUAN	Coding dan Artificial Intelligence	2.0	72.0	F	0	2
MP134	15	2	2	16	KEJURUAN	Pengelolaan Coffee Shop	4.0	144.0	F	0	2
MP135	15	3	3	15	UMUM	Pendidikan Agama dan Budi Pekerti	3.0	108.0	F	0	2
MP136	15	3	3	16	UMUM	Pendidikan Pancasila	2.0	72.0	F	0	2
MP137	15	3	3	15	UMUM	Bahasa Indonesia	3.0	108.0	F	0	2
MP138	15	3	3	16	UMUM	Pend. Jasmani, OR & Kesehatan	2.0	72.0	F	0	2
MP139	15	3	3	15	UMUM	Sejarah Indonesia	2.0	72.0	F	0	2
MP140	15	3	3	16	UMUM	Muatan Lokal Bahasa Jawa	2.0	72.0	F	0	2
MP141	15	3	3	15	KEJURUAN	Matematika	3.0	108.0	F	0	2
MP142	15	3	3	16	KEJURUAN	Bahasa Inggris	4.0	144.0	F	0	2
MP143	15	3	3	15	KEJURUAN	Desain Busana	3.0	108.0	F	0	2
MP144	15	3	3	16	KEJURUAN	Pembuatan Busana	8.0	288.0	F	0	2
MP145	15	3	3	15	KEJURUAN	Pembuatan Hiasan Busana	5.0	180.0	F	0	2
MP146	15	3	3	16	KEJURUAN	Projek Kreatif dan Kewirausahaan	5.0	180.0	F	0	2
MP147	15	3	3	15	KEJURUAN	Coding dan Artificial Intelligence	2.0	72.0	F	0	2
MP148	15	3	3	16	KEJURUAN	Pengelolaan Bahan Tekstil	4.0	144.0	F	0	2
MP149	15	3	3	15	UMUM	Pendidikan Agama dan Budi Pekerti	3.0	108.0	F	0	2
MP150	15	3	3	16	UMUM	Pendidikan Pancasila	2.0	72.0	F	0	2
MP151	15	3	3	15	UMUM	Bahasa Indonesia	3.0	108.0	F	0	2
MP152	15	3	3	16	UMUM	Pend. Jasmani, OR & Kesehatan	2.0	72.0	F	0	2
MP153	15	3	3	15	UMUM	Sejarah Indonesia	2.0	72.0	F	0	2
MP154	15	3	3	16	UMUM	Muatan Lokal Bahasa Jawa	2.0	72.0	F	0	2
MP155	15	3	3	15	KEJURUAN	Matematika	3.0	108.0	F	0	2
MP156	15	3	3	16	KEJURUAN	Bahasa Inggris	4.0	144.0	F	0	2
MP157	15	3	3	15	KEJURUAN	Desain Busana	3.0	108.0	F	0	2
MP158	15	3	3	16	KEJURUAN	Pembuatan Busana	8.0	288.0	F	0	2
MP159	15	3	3	15	KEJURUAN	Pembuatan Hiasan Busana	5.0	180.0	F	0	2
MP160	15	3	3	16	KEJURUAN	Projek Kreatif dan Kewirausahaan	5.0	180.0	F	0	2
MP161	15	3	3	15	KEJURUAN	Coding dan Artificial Intelligence	2.0	72.0	F	0	2
MP162	15	3	3	16	KEJURUAN	Pengelolaan Bahan Tekstil	4.0	144.0	F	0	2
MP163	15	1	1	15	KEJURUAN	PKL	46.0	1656.0	F	0	3
MP164	15	1	1	16	UMUM	Pendidikan Agama & Budi Pekerti	3.0	108.0	F	0	3
MP165	15	1	1	15	UMUM	Pendidikan Pancasila	2.0	72.0	F	0	3
MP166	15	1	1	16	UMUM	Bahasa Indonesia	3.0	108.0	F	0	3
MP167	15	1	1	15	UMUM	Muatan Lokal Bahasa Jawa	2.0	72.0	F	0	3
MP168	15	1	1	16	KEJURUAN	Matematika	3.0	108.0	F	0	3
MP169	15	1	1	15	KEJURUAN	Bahasa Inggris	4.0	144.0	F	0	3
MP170	15	1	1	16	KEJURUAN	Front Office	8.0	288.0	F	0	3
MP171	15	1	1	15	KEJURUAN	Housekeeping dan Laundry	8.0	288.0	F	0	3
MP172	15	1	1	16	KEJURUAN	Food and Beverage Service	6.0	216.0	F	0	3
MP173	15	1	1	15	KEJURUAN	Projek Kreatif dan Kewirausahaan	5.0	180.0	F	0	3
MP174	15	1	1	16	KEJURUAN	Bahasa Mandarin	2.0	72.0	F	0	3
MP175	15	1	1	15	KEJURUAN	Coding dan Artificial Intelligence	2.0	72.0	F	0	3
MP176	15	2	2	16	KEJURUAN	PKL	46.0	1656.0	F	0	3
MP177	15	2	2	15	UMUM	Pendidikan Agama & Budi Pekerti	3.0	108.0	F	0	3
MP178	15	2	2	16	UMUM	Pendidikan Pancasila	2.0	72.0	F	0	3
MP179	15	2	2	15	UMUM	Bahasa Indonesia	3.0	108.0	F	0	3
MP180	15	2	2	16	UMUM	Muatan Lokal Bahasa Jawa	2.0	72.0	F	0	3
MP181	15	2	2	15	KEJURUAN	Matematika	3.0	108.0	F	0	3
MP182	15	2	2	16	KEJURUAN	Bahasa Inggris	4.0	144.0	F	0	3
MP183	15	2	2	15	KEJURUAN	Pengolahan Penyajian Makanan	8.0	288.0	F	0	3
MP184	15	2	2	16	KEJURUAN	Produk Pastry dan Bakery	7.0	252.0	F	0	3
MP185	15	2	2	15	KEJURUAN	Pembuatan Kue Indonesia	7.0	252.0	F	0	3
MP186	15	2	2	16	KEJURUAN	Projek Kreatif dan Kewirausahaan	5.0	180.0	F	0	3
MP187	15	2	2	15	KEJURUAN	Coding dan Artificial Intelligence	2.0	72.0	F	0	3
MP188	15	2	2	16	KEJURUAN	Bahasa Mandarin	2.0	72.0	F	0	3
MP189	15	3	3	15	KEJURUAN	PKL	46.0	1656.0	F	0	3
MP190	15	3	3	16	UMUM	Pendidikan Agama & Budi Pekerti	3.0	108.0	F	0	3
MP191	15	3	3	15	UMUM	Pendidikan Pancasila	2.0	72.0	F	0	3
MP192	15	3	3	16	UMUM	Bahasa Indonesia	3.0	108.0	F	0	3
MP193	15	3	3	15	UMUM	Muatan Lokal Bahasa Jawa	2.0	72.0	F	0	3
MP194	15	3	3	16	KEJURUAN	Matematika	3.0	108.0	F	0	3
MP195	15	3	3	15	KEJURUAN	Bahasa Inggris	4.0	144.0	F	0	3
MP196	15	3	3	16	KEJURUAN	Pembuatan Busana Industri	10.0	360.0	F	0	3
MP197	15	3	3	15	KEJURUAN	Pembuatan Busana Custom Made	12.0	432.0	F	0	3
MP198	15	3	3	16	KEJURUAN	Projek Kreatif dan Kewirausahaan	5.0	180.0	F	0	3
MP199	15	3	3	15	KEJURUAN	Coding dan Artificial Intelligence	2.0	72.0	F	0	3
MP200	15	3	3	16	KEJURUAN	Bahasa Mandarin	2.0	72.0	F	0	3
TSV;

        $lines = explode("\n", trim($tsvData));

        foreach ($lines as $line) {
            $cols = explode("\t", trim($line, "\r\n"));

            if (count($cols) < 12) continue; // Pastikan semua kolom tersedia

            MstMapel::firstOrCreate(
                ['KODE_MAPEL' => $cols[0]], 
                [
                    'ID_KURIKULUM'            => $cols[1] !== '' ? $cols[1] : null,
                    'ID_PROG_KEAHLIAN'        => $cols[2] !== '' ? $cols[2] : null,
                    'ID_KONSENTRASI_KEAHLIAN' => $cols[3] !== '' ? $cols[3] : null,
                    'KODE_TA'                 => $cols[4] !== '' ? $cols[4] : null,
                    'KATEGORI_KEJURUAN'       => $cols[5] !== '' ? $cols[5] : null,
                    'NAMA_MAPEL'              => $cols[6] !== '' ? $cols[6] : null,
                    'JP'                      => $cols[7] !== '' ? $cols[7] : null,
                    'TOTAL_JP'                => $cols[8] !== '' ? $cols[8] : null,
                    'FASE'                    => $cols[9] !== '' ? $cols[9] : null,
                    'IS_DELETE'               => $cols[10] !== '' ? $cols[10] : null,
                    'ID_TINGKAT'              => $cols[11] !== '' ? $cols[11] : null,
                ]
            );
        }
    }
}