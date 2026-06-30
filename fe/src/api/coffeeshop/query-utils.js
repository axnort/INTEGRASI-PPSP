const toBooleanQueryValue = (value) => {
  if (value === undefined || value === null || value === '') {
    return undefined
  }

  return value ? 1 : 0
}

export {
  toBooleanQueryValue,
}
