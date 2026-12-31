/**
 * Domain shape reference for the driver portal (JSDoc only, no runtime code).
 *
 * @typedef {Object} DriverProfile
 * @property {string} uid
 * @property {string|null} name
 * @property {string|null} email
 * @property {'driver'|'rider'|'admin'|null} role
 * @property {string|null} phone
 * @property {string|null} address
 * @property {string|null} profileImage
 * @property {string|null} bio
 * @property {boolean} isProfileComplete
 *
 * @typedef {Object} RidePlace
 * @property {string} address
 * @property {number} lat
 * @property {number} lng
 *
 * @typedef {Object} PoolRider
 * @property {string} riderId
 * @property {RidePlace} pickup
 * @property {RidePlace} destination
 *
 * @typedef {Object} Ride
 * @property {string} rideId
 * @property {'requested'|'accepted'|'arrived'|'in_progress'|'completed'|'cancelled'} status
 * @property {'pool'} [type]
 * @property {string} [riderId]
 * @property {string|null} [driverId]
 * @property {RidePlace} [pickup]
 * @property {RidePlace} [destination]
 * @property {PoolRider[]} [riders]
 * @property {string[]} [riderIds]
 * @property {number} [maxSeats]
 * @property {number} [availableSeats]
 * @property {number} [fare]
 * @property {number} [distance] Optional nearby-ride pickup distance in km
 * @property {Date|string|number|{_seconds?:number,seconds?:number}} [createdAt]
 * @property {Date|string|number|{_seconds?:number,seconds?:number}} [updatedAt]
 *
 * @typedef {Object} DriverStats
 * @property {number} totalTrips
 * @property {number} completedTrips
 * @property {number} cancelledTrips
 * @property {number} activeTrips
 * @property {number} todayCompleted
 * @property {number} completedFare
 * @property {number} todayFare
 *
 * @typedef {{ lat: number, lng: number }} LatLng
 */

export {}
