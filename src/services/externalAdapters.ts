import * as Linking from "expo-linking";
import { NewsBrief, WeatherSnapshot } from "@/types/models";
import { initialWorkbenchData } from "@/data/mockData";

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

export const mockWeatherClient: WeatherClient = {
  async getTodayWeather(city) {
    return {
      ...initialWorkbenchData.weather,
      city
    };
  }
};

export const mockNewsClient: NewsClient = {
  async getDailyBriefs() {
    return initialWorkbenchData.newsBriefs;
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
