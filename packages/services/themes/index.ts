import { themeInput, type ThemeInput } from "./model";

export class ThemesService {
  saveTheme(payload: ThemeInput) {
    return themeInput.parse(payload);
  }
}

export const themesService = new ThemesService();
export default ThemesService;
