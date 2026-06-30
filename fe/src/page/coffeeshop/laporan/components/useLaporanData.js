import { useCallback, useEffect, useMemo, useState } from 'react'

const getCurrentWeekOfMonth = (date) => Math.max(1, Math.ceil(date.getDate() / 7))

export function useLaporanData(fetcher, initialFilters = {}) {
  const now = useMemo(() => new Date(), [])
  const [periodType, setPeriodType] = useState('monthly')
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [week, setWeek] = useState(getCurrentWeekOfMonth(now))
  const [semester, setSemester] = useState(now.getMonth() + 1 <= 6 ? 1 : 2)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const staticFilterKey = JSON.stringify(initialFilters)
  const requestFilters = useMemo(
    () => ({
      ...JSON.parse(staticFilterKey || '{}'),
      periodType,
      year,
      month,
      week,
      semester,
    }),
    [staticFilterKey, month, periodType, semester, week, year],
  )

  const refetch = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const result = await fetcher(requestFilters)
      setData(result)
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Gagal memuat data laporan.')
    } finally {
      setLoading(false)
    }
  }, [fetcher, requestFilters])

  useEffect(() => {
    refetch()
  }, [refetch])

  return {
    data,
    loading,
    error,
    refetch,
    periodType,
    setPeriodType,
    year,
    setYear,
    month,
    setMonth,
    week,
    setWeek,
    semester,
    setSemester,
    filters: requestFilters,
  }
}
