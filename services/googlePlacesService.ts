import { config } from '../config';

export interface GooglePlace {
  place_id: string;
  description: string;
  structured_formatting: {
    main_text: string;
    secondary_text: string;
  };
  types: string[];
}

export interface PlaceDetails {
  place_id: string;
  formatted_address: string;
  address_components: Array<{
    long_name: string;
    short_name: string;
    types: string[];
  }>;
  geometry: {
    location: {
      lat: number;
      lng: number;
    };
  };
  name?: string;
}

export interface AddressComponent {
  street_number?: string;
  street_name?: string;
  city?: string;
  state?: string;
  country?: string;
  postal_code?: string;
}

class GooglePlacesService {
  private baseUrl = 'https://maps.googleapis.com/maps/api';

  /**
   * Get place autocomplete suggestions
   */
  async getAutocompleteSuggestions(input: string, location?: { lat: number; lng: number }): Promise<GooglePlace[]> {
    try {
      if (!input || input.length < 3) {
        return [];
      }

      // Check if API key is configured
      if (!config.GOOGLE_PLACES.API_KEY || config.GOOGLE_PLACES.API_KEY === 'your_google_places_api_key') {
        console.warn('Google Places API key not configured. Please add your API key to config.ts');
        return [];
      }

      const params = new URLSearchParams({
        input,
        key: config.GOOGLE_PLACES.API_KEY,
        types: 'address',
        components: `country:${config.GOOGLE_PLACES.COUNTRY_RESTRICTION}`,
      });

      if (location) {
        params.append('location', `${location.lat},${location.lng}`);
        params.append('radius', config.GOOGLE_PLACES.AUTOCOMPLETE_RADIUS.toString());
      }

      console.log('Fetching autocomplete from:', `${this.baseUrl}/place/autocomplete/json?${params.toString().replace(/key=[^&]+/, 'key=***')}`);
      const response = await fetch(`${this.baseUrl}/place/autocomplete/json?${params}`);
      console.log('Response status:', response.status);
      const data = await response.json();
      console.log('Response data:', data);

      if (data.status !== 'OK') {
        console.error('Google Places API error:', data.status, data.error_message);
        return [];
      }

      return data.predictions || [];
    } catch (error) {
      console.error('Error fetching autocomplete suggestions:', error);
      return [];
    }
  }

  /**
   * Get detailed place information
   */
  async getPlaceDetails(placeId: string): Promise<PlaceDetails | null> {
    try {
      // Check if API key is configured
      if (!config.GOOGLE_PLACES.API_KEY || config.GOOGLE_PLACES.API_KEY === 'your_google_places_api_key') {
        console.warn('Google Places API key not configured. Please add your API key to config.ts');
        return null;
      }

      const params = new URLSearchParams({
        place_id: placeId,
        key: config.GOOGLE_PLACES.API_KEY,
        fields: 'place_id,formatted_address,address_components,geometry,name',
      });

      const response = await fetch(`${this.baseUrl}/place/details/json?${params}`);
      const data = await response.json();

      if (data.status !== 'OK') {
        console.error('Google Places API error:', data.status, data.error_message);
        return null;
      }

      return data.result;
    } catch (error) {
      console.error('Error fetching place details:', error);
      return null;
    }
  }

  /**
   * Geocode an address to get coordinates
   */
  async geocodeAddress(address: string): Promise<{ lat: number; lng: number } | null> {
    try {
      // Check if API key is configured
      if (!config.GOOGLE_PLACES.API_KEY || config.GOOGLE_PLACES.API_KEY === 'your_google_places_api_key') {
        console.warn('Google Places API key not configured. Please add your API key to config.ts');
        return null;
      }

      const params = new URLSearchParams({
        address,
        key: config.GOOGLE_PLACES.API_KEY,
      });

      const response = await fetch(`${this.baseUrl}/geocode/json?${params}`);
      const data = await response.json();

      if (data.status !== 'OK' || !data.results?.[0]) {
        console.error('Google Geocoding API error:', data.status, data.error_message);
        return null;
      }

      const location = data.results[0].geometry.location;
      return {
        lat: location.lat,
        lng: location.lng,
      };
    } catch (error) {
      console.error('Error geocoding address:', error);
      return null;
    }
  }

  /**
   * Reverse geocode coordinates to get address
   */
  async reverseGeocode(lat: number, lng: number): Promise<string | null> {
    try {
      // Check if API key is configured
      if (!config.GOOGLE_PLACES.API_KEY || config.GOOGLE_PLACES.API_KEY === 'your_google_places_api_key') {
        console.warn('Google Places API key not configured. Please add your API key to config.ts');
        return null;
      }

      const params = new URLSearchParams({
        latlng: `${lat},${lng}`,
        key: config.GOOGLE_PLACES.API_KEY,
        result_type: 'street_address',
      });

      const response = await fetch(`${this.baseUrl}/geocode/json?${params}`);
      const data = await response.json();

      if (data.status !== 'OK' || !data.results?.[0]) {
        console.error('Google Reverse Geocoding API error:', data.status, data.error_message);
        return null;
      }

      return data.results[0].formatted_address;
    } catch (error) {
      console.error('Error reverse geocoding:', error);
      return null;
    }
  }

  /**
   * Parse address components into structured format
   */
  parseAddressComponents(addressComponents: PlaceDetails['address_components']): AddressComponent {
    const result: AddressComponent = {};

    addressComponents.forEach(component => {
      if (component.types.includes('street_number')) {
        result.street_number = component.long_name;
      } else if (component.types.includes('route')) {
        result.street_name = component.long_name;
      } else if (component.types.includes('locality')) {
        result.city = component.long_name;
      } else if (component.types.includes('administrative_area_level_1')) {
        result.state = component.short_name;
      } else if (component.types.includes('country')) {
        result.country = component.long_name;
      } else if (component.types.includes('postal_code')) {
        result.postal_code = component.long_name;
      }
    });

    return result;
  }

  /**
   * Format address from components
   */
  formatAddressFromComponents(components: AddressComponent): string {
    const parts = [];
    if (components.street_number && components.street_name) {
      parts.push(`${components.street_number} ${components.street_name}`);
    } else if (components.street_name) {
      parts.push(components.street_name);
    }
    if (components.city) parts.push(components.city);
    if (components.state) parts.push(components.state);
    if (components.postal_code) parts.push(components.postal_code);

    return parts.join(', ');
  }
}

export const googlePlacesService = new GooglePlacesService();
