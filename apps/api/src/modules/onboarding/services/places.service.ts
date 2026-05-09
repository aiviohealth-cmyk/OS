const PLACES_API_BASE = "https://maps.googleapis.com/maps/api/place";

function getApiKey(): string {
  const key = process.env["GOOGLE_PLACES_API_KEY"];
  if (!key) throw new Error("GOOGLE_PLACES_API_KEY is not configured");
  return key;
}

export interface AutocompleteResult {
  placeId: string;
  description: string;
  mainText: string;
  secondaryText: string;
}

export interface PlaceDetails {
  name: string;
  address: string;
  phone: string | null;
  placeId: string;
}

export async function searchPlaces(
  query: string,
): Promise<AutocompleteResult[]> {
  const key = getApiKey();
  const url = new URL(`${PLACES_API_BASE}/autocomplete/json`);
  url.searchParams.set("input", query);
  url.searchParams.set("key", key);
  url.searchParams.set("language", "de");
  url.searchParams.set("components", "country:de");
  url.searchParams.set("types", "establishment");

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error(`Google Places API error: ${response.status}`);
  }

  const data = (await response.json()) as {
    status: string;
    predictions?: Array<{
      place_id: string;
      description: string;
      structured_formatting: { main_text: string; secondary_text: string };
    }>;
  };

  if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
    throw new Error(`Google Places API status: ${data.status}`);
  }

  return (data.predictions ?? []).map((p) => ({
    placeId: p.place_id,
    description: p.description,
    mainText: p.structured_formatting.main_text,
    secondaryText: p.structured_formatting.secondary_text,
  }));
}

export async function getPlaceDetails(placeId: string): Promise<PlaceDetails> {
  const key = getApiKey();
  const url = new URL(`${PLACES_API_BASE}/details/json`);
  url.searchParams.set("place_id", placeId);
  url.searchParams.set("key", key);
  url.searchParams.set("language", "de");
  url.searchParams.set(
    "fields",
    "name,formatted_address,formatted_phone_number",
  );

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error(`Google Places API error: ${response.status}`);
  }

  const data = (await response.json()) as {
    status: string;
    result?: {
      name: string;
      formatted_address: string;
      formatted_phone_number?: string;
    };
  };

  if (data.status !== "OK" || !data.result) {
    throw new Error(`Google Places API status: ${data.status}`);
  }

  return {
    name: data.result.name,
    address: data.result.formatted_address,
    phone: data.result.formatted_phone_number ?? null,
    placeId,
  };
}
