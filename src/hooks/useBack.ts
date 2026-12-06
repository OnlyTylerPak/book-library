import { useLocation, useNavigate } from 'react-router-dom'

/**
 * Back button behavior: go back in history when we got here from inside the app,
 * otherwise (opened from a link or a refresh) go to the library.
 */
export function useBack(fallback = '/') {
  const navigate = useNavigate()
  const location = useLocation()
  return () => (location.key === 'default' ? navigate(fallback, { replace: true }) : navigate(-1))
}
