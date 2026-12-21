export function 补两位(zhi: number): string {
  return String(zhi).padStart(2, '0')
}

export function 格式化为时分(riQi: Date): string {
  return `${补两位(riQi.getHours())}:${补两位(riQi.getMinutes())}`
}
