export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  const apiError = error.response?.data?.error;
  if (apiError?.details && Array.isArray(apiError.details) && apiError.details.length > 0) {
    return apiError.details[0].message || apiError.message || fallback;
  }
  if (apiError?.message) return apiError.message;

  const status = error.response?.status;
  // Vite dev proxy returns an empty 500/502/504 when the local Express backend is unreachable
  if (status && [500, 502, 503, 504].includes(status) && !error.response?.data?.error) {
    return 'Cannot reach the VibePost API server. Verify the backend is running and try again.';
  }

  if (error.code === 'ECONNABORTED') return 'Request timed out. Please try again.';
  if (error.message === 'Network Error') {
    return 'Cannot reach the server. Check your connection and try again.';
  }
  return error.message || fallback;
}

export function getFieldErrors(error) {
  const apiError = error?.response?.data?.error;
  const fieldErrors = {};
  if (!apiError) return fieldErrors;

  if (Array.isArray(apiError.details)) {
    for (const item of apiError.details) {
      if (item?.field && item?.message && !fieldErrors[item.field]) {
        fieldErrors[item.field] = item.message;
      }
    }
  } else if (apiError.details?.field && apiError.message) {
    fieldErrors[apiError.details.field] = apiError.message;
  }

  return fieldErrors;
}

export function getErrorCode(error) {
  return error?.response?.data?.error?.code || null;
}
