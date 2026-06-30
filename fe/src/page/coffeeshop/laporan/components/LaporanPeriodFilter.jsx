import { Card, CardBody } from '../../../../components/ui/Card.jsx'
import Input from '../../../../components/ui/Input.jsx'
import Select from '../../../../components/ui/Select.jsx'

const MONTHS = [
  { value: 1, label: 'Januari' },
  { value: 2, label: 'Februari' },
  { value: 3, label: 'Maret' },
  { value: 4, label: 'April' },
  { value: 5, label: 'Mei' },
  { value: 6, label: 'Juni' },
  { value: 7, label: 'Juli' },
  { value: 8, label: 'Agustus' },
  { value: 9, label: 'September' },
  { value: 10, label: 'Oktober' },
  { value: 11, label: 'November' },
  { value: 12, label: 'Desember' },
]

const WEEKS = [
  { value: 1, label: 'Minggu 1' },
  { value: 2, label: 'Minggu 2' },
  { value: 3, label: 'Minggu 3' },
  { value: 4, label: 'Minggu 4' },
  { value: 5, label: 'Minggu 5' },
]

export default function LaporanPeriodFilter({
  periodType,
  onPeriodTypeChange,
  year,
  onYearChange,
  month,
  onMonthChange,
  week,
  onWeekChange,
  semester,
  onSemesterChange,
}) {
  return (
    <Card className="shadow-sm border-0">
      <CardBody className="p-3">
        <div className="row g-3 align-items-end">
          <div className="col-12 col-md-3">
            <Select
              id="laporan-period-type"
              label="Periode"
              value={periodType}
              onChange={(event) => onPeriodTypeChange(event.target.value)}
            >
              <option value="weekly">Mingguan</option>
              <option value="monthly">Bulanan</option>
              <option value="semester">Semester</option>
            </Select>
          </div>

          <div className="col-12 col-md-3">
            <Input
              id="laporan-year"
              label="Tahun"
              type="number"
              min="2020"
              max="2100"
              value={year}
              onChange={(event) => onYearChange(Number(event.target.value))}
            />
          </div>

          {periodType !== 'semester' ? (
            <div className="col-12 col-md-3">
              <Select
                id="laporan-month"
                label="Bulan"
                value={month}
                onChange={(event) => onMonthChange(Number(event.target.value))}
              >
                {MONTHS.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </Select>
            </div>
          ) : null}

          {periodType === 'weekly' ? (
            <div className="col-12 col-md-3">
              <Select
                id="laporan-week"
                label="Minggu"
                value={week}
                onChange={(event) => onWeekChange(Number(event.target.value))}
              >
                {WEEKS.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </Select>
            </div>
          ) : null}

          {periodType === 'semester' ? (
            <div className="col-12 col-md-3">
              <Select
                id="laporan-semester"
                label="Semester"
                value={semester}
                onChange={(event) => onSemesterChange(Number(event.target.value))}
              >
                <option value={1}>Semester 1</option>
                <option value={2}>Semester 2</option>
              </Select>
            </div>
          ) : null}
        </div>
      </CardBody>
    </Card>
  )
}
