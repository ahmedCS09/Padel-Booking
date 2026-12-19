export const getDayOfWeek = (dateStr) => {
    const [year, month, day] = (dateStr || "").split("-").map(Number)
    if (!year || !month || !day) return -1
    return new Date(year, month - 1, day).getDay()
}

export const getCourtPackageHourlyRate = (timePeriod, dateStr, fallbackRate = 2500) => {
    const day = getDayOfWeek(dateStr)
    const isFriOrSat = day === 5 || day === 6
    const isSunday = day === 0

    if (timePeriod === "Morning") return 2500
    if (timePeriod === "Afternoon") return 1500
    if (timePeriod === "Evening") return 2500
    if ((timePeriod === "Night" || timePeriod === "Late Night") && isFriOrSat) return 4500
    if (timePeriod === "Night" && isSunday) return 4500
    if (timePeriod === "Night") return 3500
    if (timePeriod === "Late Night") return 3000

    return Number(fallbackRate) || 2500
}
