export const apiServerFetch = async (
  path: string,
  requestOptions: RequestInit = {}
) => {
  const headers: Record<string, string> = (requestOptions.headers as Record<
    string,
    string
  >) || {
    'Content-Type': 'application/json',
  };

  return fetch(`${process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL}${path}`, {
    headers,
    body: requestOptions.body,
    ...requestOptions,
  });
};
