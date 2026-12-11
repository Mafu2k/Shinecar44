export interface Review {
  author: string;
  text: string;
}

export const GOOGLE_RATING = { score: "5,0", source: "Opinie z Google" } as const;

export const REVIEWS: readonly Review[] = [
  {
    author: "Łukasz",
    text: "Świetna robota! Auto po detailingu w Shine Car wygląda jak nowe, lakier lśni, wnętrze dopieszczone w każdym detalu. Widać, że znają się na rzeczy i robią to z pasją. Na pewno wrócę. Polecam!",
  },
  {
    author: "Patryk",
    text: "Jestem bardzo zadowolony, korzystałem z usługi prania tapicerki + czyszczenie premium wnętrza i nie żałuję. Auto nabrało nowego życia, teraz podróże i długie trasy są o wiele przyjemniejsze.",
  },
  {
    author: "Oliwia",
    text: "Jestem zadowolona z pracy jaką wykonali chłopaki, jeden dzień wystarczył żeby auto było doprowadzone do pełnego blasku. Dzięki!",
  },
  {
    author: "Mateusz",
    text: "Samochód wyczyszczony bardzo skrupulatnie. Śmiało mogę polecić, jestem bardzo zadowolony. Zyskaliście stałego klienta!",
  },
  {
    author: "Bartosz",
    text: "Świetne studio! Pełen profesjonalizm, super podejście i efekty, które przerosły moje oczekiwania. Polecam!",
  },
  {
    author: "Kania",
    text: "Szczerze polecam, robią dobrą robotę, jakość usług na najwyższym poziomie. Auto mimo wieku po wizycie w studiu wyglądało prawie jak nowe, lakier błyszczał, plastiki odzyskały dawną czerń a środek był nie do poznania.",
  },
];
