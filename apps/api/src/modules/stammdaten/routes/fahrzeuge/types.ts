export interface Fahrzeug {
  id: string;
  marke: string;
  modell: string;
  kennzeichen: string;
  sitze: number;
  elektro: boolean;
}

export interface FahrzeugInput {
  marke: string;
  modell: string;
  kennzeichen: string;
  sitze: number;
  elektro: boolean;
}
