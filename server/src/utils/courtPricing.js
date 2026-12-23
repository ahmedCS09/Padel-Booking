import { parseTimeRanges } from "./bookingSlots.js";

const HOUR = 60;

// Keep in sync with client/src/utils/courtPricing.js and the mobile app's
// getSlotPrice (src/utils/booking.js), or correct payments will be refunded.
const getHourlyRate = (hour, day) => {
    const isFriOrSat = day === 5 || day === 6;
    if (hour >= 2 && hour < 7) return isFriOrSat ? 4500 : 3000; // Late night
    if (hour >= 7 && hour < 12) return 2500; // Morning
    if (hour >= 12 && hour < 16) return 1500; // Afternoon
    if (hour >= 16 && hour < 19) return 2500; // Evening
    return isFriOrSat || day === 0 ? 4500 : 3500; // Night, 7 PM - 2 AM
};

/**
 * Returns the price in PKR of a slot such as "8:00 AM - 10:00 AM, 1:00 PM -
 * 2:00 PM" on a YYYY-MM-DD date, or null if either is not valid.
 */
export const getBookingPrice = (date, timeSlot) => {
    if (typeof timeSlot !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    const day = new Date(`${date}T00:00:00Z`);
    if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) return null;

    const ranges = parseTimeRanges(timeSlot);
    if (ranges.length !== timeSlot.split(",").length) return null;
    if (ranges.some(({ start, end }) => start % HOUR !== 0 || end % HOUR !== 0)) return null;

    let total = 0;
    for (const { start, end } of ranges) {
        for (let time = start; time < end; time += HOUR) {
            total += getHourlyRate((time / HOUR) % 24, day.getUTCDay());
        }
    }
    return total;
};
