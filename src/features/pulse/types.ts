export type NextRunEntry = {
  id: string;
  status: string;
  draw: number | null;
  weightLbs: number | null;
  horse: {
    id: string;
    name: string;
    photos: Array<{ url: string; caption?: string }>;
  };
  race: {
    id: string;
    name: string | null;
    postTime: string;
    meeting: {
      id: string;
      date: string;
      course: {
        id: string;
        name: string;
      };
    };
  };
  jockey: { id: string; name: string } | null;
};

export type LatestResult = {
  id: string;
  finishingPosition: number | null;
  // Result code when there is no position ("PU", "UR"). Absent on older payloads.
  outcomeCode?: string | null;
  horse: {
    id: string;
    name: string;
  };
  race: {
    id: string;
    postTime: string;
    meeting: {
      course: {
        name: string;
      };
    };
  };
};
