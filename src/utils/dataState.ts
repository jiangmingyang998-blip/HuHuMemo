import { WeightGoal, WeatherSnapshot } from "@/types/models";

export const hasWeightGoal = (goal: WeightGoal) =>
  goal.startWeight > 0 && goal.targetWeight > 0 && goal.startWeight !== goal.targetWeight;

export const isWeatherConfigured = (weather: WeatherSnapshot) => weather.configured === true;
