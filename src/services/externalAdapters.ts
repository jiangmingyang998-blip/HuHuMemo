import * as Linking from "expo-linking";
import { NewsBrief, WeatherSnapshot } from "@/types/models";

export const sourceWhitelist = [
  "https://www.gov.cn/",
  "https://www.pbc.gov.cn/",
  "https://www.stats.gov.cn/",
  "https://www.xinhuanet.com/"
];

export interface WeatherClient {
  getTodayWeather(city: string): Promise<WeatherSnapshot>;
}

export interface NewsClient {
  getDailyBriefs(): Promise<NewsBrief[]>;
}

/** Dev-only mock. Production must use a real client or show NOT CONFIGURED. */
export const createMockWeatherClient = (snapshot: WeatherSnapshot): WeatherClient => ({
  async getTodayWeather(city) {
    return {
      ...snapshot,
      city,
      configured: true
    };
  }
});

/** Dev-only mock. Production must use a real client or show NOT CONFIGURED. */
export const createMockNewsClient = (briefs: NewsBrief[]): NewsClient => ({
  async getDailyBriefs() {
    return briefs;
  }
});

export const unconfiguredWeatherClient: WeatherClient = {
  async getTodayWeather() {
    throw new Error("WEATHER_NOT_CONFIGURED");
  }
};

export const unconfiguredNewsClient: NewsClient = {
  async getDailyBriefs() {
    throw new Error("NEWS_NOT_CONFIGURED");
  }
};

export const openBilibili = async (url?: string) => {
  if (!url) return false;
  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
    return true;
  }
  return false;
};
