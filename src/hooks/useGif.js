import { useEffect, useState } from "react";

const API_KEY = import.meta.env.VITE_GIPHY_API;

// Finds a GIF for the keyword. Returns "" when there is no key or no result.
const useGif = (keyword) => {
  const [url, setUrl] = useState("");

  useEffect(() => {
    if (!API_KEY || !keyword) return;
    const controller = new AbortController();
    const query = new URLSearchParams({ api_key: API_KEY, q: keyword, limit: "1", rating: "g" });
    fetch(`https://api.giphy.com/v1/gifs/search?${query}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : { data: [] }))
      .then(({ data }) => setUrl(data[0]?.images?.downsized_medium?.url || ""))
      .catch(() => {});
    return () => controller.abort();
  }, [keyword]);

  return url;
};

export default useGif;
