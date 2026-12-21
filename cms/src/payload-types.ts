/* eslint-disable */

export type SupportedTimezones =
  | 'Pacific/Midway'
  | 'Pacific/Niue'
  | 'Pacific/Honolulu'
  | 'Pacific/Rarotonga'
  | 'America/Anchorage'
  | 'Pacific/Gambier'
  | 'America/Los_Angeles'
  | 'America/Tijuana'
  | 'America/Denver'
  | 'America/Phoenix'
  | 'America/Chicago'
  | 'America/Guatemala'
  | 'America/New_York'
  | 'America/Bogota'
  | 'America/Caracas'
  | 'America/Santiago'
  | 'America/Buenos_Aires'
  | 'America/Sao_Paulo'
  | 'Atlantic/South_Georgia'
  | 'Atlantic/Azores'
  | 'Atlantic/Cape_Verde'
  | 'Europe/London'
  | 'Europe/Berlin'
  | 'Africa/Lagos'
  | 'Europe/Athens'
  | 'Africa/Cairo'
  | 'Europe/Moscow'
  | 'Asia/Riyadh'
  | 'Asia/Dubai'
  | 'Asia/Baku'
  | 'Asia/Karachi'
  | 'Asia/Tashkent'
  | 'Asia/Calcutta'
  | 'Asia/Dhaka'
  | 'Asia/Almaty'
  | 'Asia/Jakarta'
  | 'Asia/Bangkok'
  | 'Asia/Shanghai'
  | 'Asia/Singapore'
  | 'Asia/Tokyo'
  | 'Asia/Seoul'
  | 'Australia/Brisbane'
  | 'Australia/Sydney'
  | 'Pacific/Guam'
  | 'Pacific/Noumea'
  | 'Pacific/Auckland'
  | 'Pacific/Fiji';

export interface Config {
  auth: {
    uzytkownicy: UzytkownicyAuthOperations;
  };
  blocks: {};
  collections: {
    uzytkownicy: User;
    'proby-logowania': ProbyLogowania;
    media: Media;
    oferty: Oferty;
    paski: Paski;
    'totp-attempts': TotpAttempt;
    'payload-kv': PayloadKv;
    'payload-locked-documents': PayloadLockedDocument;
    'payload-preferences': PayloadPreference;
    'payload-migrations': PayloadMigration;
  };
  collectionsJoins: {};
  collectionsSelect: {
    uzytkownicy: UzytkownicySelect<false> | UzytkownicySelect<true>;
    'proby-logowania': ProbyLogowaniaSelect<false> | ProbyLogowaniaSelect<true>;
    media: MediaSelect<false> | MediaSelect<true>;
    oferty: OfertySelect<false> | OfertySelect<true>;
    paski: PaskiSelect<false> | PaskiSelect<true>;
    'totp-attempts': TotpAttemptsSelect<false> | TotpAttemptsSelect<true>;
    'payload-kv': PayloadKvSelect<false> | PayloadKvSelect<true>;
    'payload-locked-documents': PayloadLockedDocumentsSelect<false> | PayloadLockedDocumentsSelect<true>;
    'payload-preferences': PayloadPreferencesSelect<false> | PayloadPreferencesSelect<true>;
    'payload-migrations': PayloadMigrationsSelect<false> | PayloadMigrationsSelect<true>;
  };
  db: {
    defaultIDType: number;
  };
  fallbackLocale: null;
  globals: {};
  globalsSelect: {};
  locale: null;
  widgets: {
    collections: CollectionsWidget;
  };
  user: User;
  jobs: {
    tasks: unknown;
    workflows: unknown;
  };
}
export interface UzytkownicyAuthOperations {
  forgotPassword: {
    email: string;
    password: string;
  };
  login: {
    email: string;
    password: string;
  };
  registerFirstUser: {
    email: string;
    password: string;
  };
  unlock: {
    email: string;
    password: string;
  };
}
export interface User {
  id: number;
  imie?: string | null;
  rola: 'wlasciciel' | 'redaktor' | 'strona';
  totpSecret?: string | null;
  hasTotp?: boolean | null;
  updatedAt: string;
  createdAt: string;
  enableAPIKey?: boolean | null;
  apiKey?: string | null;
  apiKeyIndex?: string | null;
  hasAPIKey?: boolean | null;
  email: string;
  resetPasswordToken?: string | null;
  resetPasswordExpiration?: string | null;
  salt?: string | null;
  hash?: string | null;
  resetPasswordRequestedAt?: string | null;
  loginAttempts?: number | null;
  lockUntil?: string | null;
  sessions?:
    | {
        id: string;
        createdAt?: string | null;
        expiresAt: string;
      }[]
    | null;
  password?: string | null;
  collection: 'uzytkownicy';
}
export interface ProbyLogowania {
  id: number;
  ip: string;
  at: string;
  updatedAt: string;
  createdAt: string;
}
export interface Media {
  id: number;
  alt: string;
  prefix?: string | null;
  _objectKey?: string | null;
  updatedAt: string;
  createdAt: string;
  deletedAt?: string | null;
  url?: string | null;
  thumbnailURL?: string | null;
  filename?: string | null;
  mimeType?: string | null;
  filesize?: number | null;
  width?: number | null;
  height?: number | null;
  focalX?: number | null;
  focalY?: number | null;
  sizes?: {
    w480?: {
      url?: string | null;
      width?: number | null;
      height?: number | null;
      mimeType?: string | null;
      filesize?: number | null;
      filename?: string | null;
    };
    w800?: {
      url?: string | null;
      width?: number | null;
      height?: number | null;
      mimeType?: string | null;
      filesize?: number | null;
      filename?: string | null;
    };
    w1200?: {
      url?: string | null;
      width?: number | null;
      height?: number | null;
      mimeType?: string | null;
      filesize?: number | null;
      filename?: string | null;
    };
    w1600?: {
      url?: string | null;
      width?: number | null;
      height?: number | null;
      mimeType?: string | null;
      filesize?: number | null;
      filename?: string | null;
    };
    w2400?: {
      url?: string | null;
      width?: number | null;
      height?: number | null;
      mimeType?: string | null;
      filesize?: number | null;
      filename?: string | null;
    };
  };
}
export interface Oferty {
  id: number;
  _order?: string | null;
  tytul: string;
  adres?: string | null;
  zajawka: string;
  opis?: {
    root: {
      type: string;
      children: {
        type: any;
        version: number;
        [k: string]: unknown;
      }[];
      direction: ('ltr' | 'rtl') | null;
      format: 'left' | 'start' | 'center' | 'right' | 'end' | 'justify' | '';
      indent: number;
      version: number;
    };
    [k: string]: unknown;
  } | null;
  opisHtml?: string | null;
  zdjecie: number | Media;
  galeria?: (number | Media)[] | null;
  etykieta?: string | null;
  cena: {
    rodzaj: 'brak' | 'procent' | 'kwota' | 'bylo-jest';
    procent?: number | null;
    kwota?: number | null;
    bylo?: number | null;
    jest?: number | null;
  };
  usluga?:
    | (
        | 'pakiety'
        | 'czyszczenie-wnetrza'
        | 'mycie-detailingowe'
        | 'korekta-lakieru'
        | 'powloki-ceramiczne'
        | 'folie-ppf'
      )
    | null;
  warunki?: string | null;
  przycisk?: {
    rodzaj?: ('telefon' | 'formularz' | 'sklep' | 'link') | null;
    wiadomosc?: string | null;
    url?: string | null;
    etykieta?: string | null;
  };
  od?: string | null;
  do?: string | null;
  naGlownej?: boolean | null;
  seo?: {
    tytul?: string | null;
    opis?: string | null;
    obrazek?: (number | null) | Media;
  };
  updatedAt: string;
  createdAt: string;
  deletedAt?: string | null;
  _status?: ('draft' | 'published') | null;
}
export interface Paski {
  id: number;
  _order?: string | null;
  tekst: string;
  link: {
    rodzaj: 'brak' | 'podstrona' | 'oferta' | 'telefon' | 'adres';
    sciezka?:
      | (
          | '/'
          | '/uslugi'
          | '/kalkulator'
          | '/oferty'
          | '/realizacje'
          | '/voucher'
          | '/sklep'
          | '/kontakt'
          | '/o-nas'
          | '/polityka-prywatnosci'
        )
      | null;
    oferta?: (number | null) | Oferty;
    url?: string | null;
  };
  ikona: 'brak' | 'procent' | 'prezent' | 'zegar' | 'telefon';
  kolor: 'czerwony' | 'czarny' | 'bialy' | 'grafit';
  animacja: 'przewijanie' | 'przenikanie' | 'wjazd' | 'pulsowanie' | 'brak';
  tempo?: ('wolne' | 'normalne' | 'szybkie') | null;
  zamykany?: boolean | null;
  od?: string | null;
  do?: string | null;
  odliczanie?: boolean | null;
  gdzie: 'wszedzie' | 'wybrane';
  strony?:
    | (
        | '/'
        | '/uslugi'
        | '/kalkulator'
        | '/oferty'
        | '/realizacje'
        | '/voucher'
        | '/sklep'
        | '/kontakt'
        | '/o-nas'
        | '/polityka-prywatnosci'
      )[]
    | null;
  updatedAt: string;
  createdAt: string;
  deletedAt?: string | null;
  _status?: ('draft' | 'published') | null;
}
export interface TotpAttempt {
  id: string;
  attempts: number;
  lockUntil?: string | null;
}
export interface PayloadKv {
  id: number;
  key: string;
  data:
    | {
        [k: string]: unknown;
      }
    | unknown[]
    | string
    | number
    | boolean
    | null;
}
export interface PayloadLockedDocument {
  id: number;
  document?:
    | ({
        relationTo: 'uzytkownicy';
        value: number | User;
      } | null)
    | ({
        relationTo: 'proby-logowania';
        value: number | ProbyLogowania;
      } | null)
    | ({
        relationTo: 'media';
        value: number | Media;
      } | null)
    | ({
        relationTo: 'oferty';
        value: number | Oferty;
      } | null)
    | ({
        relationTo: 'paski';
        value: number | Paski;
      } | null);
  globalSlug?: string | null;
  user: {
    relationTo: 'uzytkownicy';
    value: number | User;
  };
  updatedAt: string;
  createdAt: string;
}
export interface PayloadPreference {
  id: number;
  user: {
    relationTo: 'uzytkownicy';
    value: number | User;
  };
  key?: string | null;
  value?:
    | {
        [k: string]: unknown;
      }
    | unknown[]
    | string
    | number
    | boolean
    | null;
  updatedAt: string;
  createdAt: string;
}
export interface PayloadMigration {
  id: number;
  name?: string | null;
  batch?: number | null;
  updatedAt: string;
  createdAt: string;
}
export interface UzytkownicySelect<T extends boolean = true> {
  imie?: T;
  rola?: T;
  totpSecret?: T;
  hasTotp?: T;
  updatedAt?: T;
  createdAt?: T;
  enableAPIKey?: T;
  apiKey?: T;
  apiKeyIndex?: T;
  hasAPIKey?: T;
  email?: T;
  resetPasswordToken?: T;
  resetPasswordExpiration?: T;
  salt?: T;
  hash?: T;
  resetPasswordRequestedAt?: T;
  loginAttempts?: T;
  lockUntil?: T;
  sessions?:
    | T
    | {
        id?: T;
        createdAt?: T;
        expiresAt?: T;
      };
}
export interface ProbyLogowaniaSelect<T extends boolean = true> {
  ip?: T;
  at?: T;
  updatedAt?: T;
  createdAt?: T;
}
export interface MediaSelect<T extends boolean = true> {
  alt?: T;
  prefix?: T;
  _objectKey?: T;
  updatedAt?: T;
  createdAt?: T;
  deletedAt?: T;
  url?: T;
  thumbnailURL?: T;
  filename?: T;
  mimeType?: T;
  filesize?: T;
  width?: T;
  height?: T;
  focalX?: T;
  focalY?: T;
  sizes?:
    | T
    | {
        w480?:
          | T
          | {
              url?: T;
              width?: T;
              height?: T;
              mimeType?: T;
              filesize?: T;
              filename?: T;
            };
        w800?:
          | T
          | {
              url?: T;
              width?: T;
              height?: T;
              mimeType?: T;
              filesize?: T;
              filename?: T;
            };
        w1200?:
          | T
          | {
              url?: T;
              width?: T;
              height?: T;
              mimeType?: T;
              filesize?: T;
              filename?: T;
            };
        w1600?:
          | T
          | {
              url?: T;
              width?: T;
              height?: T;
              mimeType?: T;
              filesize?: T;
              filename?: T;
            };
        w2400?:
          | T
          | {
              url?: T;
              width?: T;
              height?: T;
              mimeType?: T;
              filesize?: T;
              filename?: T;
            };
      };
}
export interface OfertySelect<T extends boolean = true> {
  _order?: T;
  tytul?: T;
  adres?: T;
  zajawka?: T;
  opis?: T;
  opisHtml?: T;
  zdjecie?: T;
  galeria?: T;
  etykieta?: T;
  cena?:
    | T
    | {
        rodzaj?: T;
        procent?: T;
        kwota?: T;
        bylo?: T;
        jest?: T;
      };
  usluga?: T;
  warunki?: T;
  przycisk?:
    | T
    | {
        rodzaj?: T;
        wiadomosc?: T;
        url?: T;
        etykieta?: T;
      };
  od?: T;
  do?: T;
  naGlownej?: T;
  seo?:
    | T
    | {
        tytul?: T;
        opis?: T;
        obrazek?: T;
      };
  updatedAt?: T;
  createdAt?: T;
  deletedAt?: T;
  _status?: T;
}
export interface PaskiSelect<T extends boolean = true> {
  _order?: T;
  tekst?: T;
  link?:
    | T
    | {
        rodzaj?: T;
        sciezka?: T;
        oferta?: T;
        url?: T;
      };
  ikona?: T;
  kolor?: T;
  animacja?: T;
  tempo?: T;
  zamykany?: T;
  od?: T;
  do?: T;
  odliczanie?: T;
  gdzie?: T;
  strony?: T;
  updatedAt?: T;
  createdAt?: T;
  deletedAt?: T;
  _status?: T;
}
export interface TotpAttemptsSelect<T extends boolean = true> {
  id?: T;
  attempts?: T;
  lockUntil?: T;
}
export interface PayloadKvSelect<T extends boolean = true> {
  key?: T;
  data?: T;
}
export interface PayloadLockedDocumentsSelect<T extends boolean = true> {
  document?: T;
  globalSlug?: T;
  user?: T;
  updatedAt?: T;
  createdAt?: T;
}
export interface PayloadPreferencesSelect<T extends boolean = true> {
  user?: T;
  key?: T;
  value?: T;
  updatedAt?: T;
  createdAt?: T;
}
export interface PayloadMigrationsSelect<T extends boolean = true> {
  name?: T;
  batch?: T;
  updatedAt?: T;
  createdAt?: T;
}
export interface CollectionsWidget {
  data?: {
    [k: string]: unknown;
  };
  width: 'full';
}
export interface Auth {
  [k: string]: unknown;
}


declare module 'payload' {
  export interface GeneratedTypes extends Config {}
}