export interface LocationFuzzer {
  fuzz(latitude: number, longitude: number): { latitude: number; longitude: number }
}

export class RandomLocationFuzzer implements LocationFuzzer {
  constructor(private readonly radiusMetres = 250) {}

  fuzz(latitude: number, longitude: number) {
    const bearing = Math.random() * Math.PI * 2
    const distance = Math.random() * this.radiusMetres
    const earthRadius = 6378137
    const latOffset = (distance * Math.cos(bearing)) / earthRadius
    const lonOffset =
      (distance * Math.sin(bearing)) /
      (earthRadius * Math.cos((latitude * Math.PI) / 180))

    return {
      latitude: latitude + (latOffset * 180) / Math.PI,
      longitude: longitude + (lonOffset * 180) / Math.PI,
    }
  }
}
