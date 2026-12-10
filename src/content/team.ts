import type { TeamContent } from "./types";

export const team: TeamContent = {
  heading: "General partners",
  members: [
    {
      slug: "aneesh-mazumder",
      name: "Aneesh Mazumder",
      role: "General Partner",
      bachTitle: "Kapellmeister",
      bio: "Aneesh Mazumder is a General Partner at Bach Square Ventures. He is an A.B. candidate at Harvard College in Neuroscience and Government. He conducts Alzheimer's disease research in the Genetics and Aging Research Unit at Massachusetts General Hospital and works on clinical AI in the MESH Incubator at Mass General Brigham. He co-founded HealthPath Horizons and serves on the board of Paxera Health.",
      funFact:
        "Aneesh is a larper. Kapellmeister is the first title he has held outside a campaign.",
      profileUrl: "https://www.linkedin.com/in/aneesh-mazumder/",
      profileLabel: "linkedin.com/in/aneesh-mazumder",
    },
    {
      slug: "krishna-rajagopal",
      name: "Krishna Rajagopal",
      role: "General Partner",
      bachTitle: "Konzertmeister",
      bio: "Krishna Rajagopal is a General Partner at Bach Square Ventures. He is an A.B. candidate at Harvard College, Class of 2028, where his work sits at the intersection of embryology, mathematics, and medicine. He is Vice President, Strategy and Growth at the Harvard Aging Initiative, a Harvard College Research Program Fellow, and a co-author of work published in Innovation in Aging. Before Harvard he attended the North Carolina School of Science and Mathematics, and he was a Haydn Academy and Beethoven Academy Fellow at the Smithsonian Institution.",
      funFact: "Krishna is a philosophy and music savant. He is the partner who checks the counterpoint.",
      profileUrl: "https://www.linkedin.com/in/ksrajagopal",
      profileLabel: "linkedin.com/in/ksrajagopal",
    },
  ],
  funFactLabel: "Fun fact",
  extraDefaults: { role: "Partner", bachTitle: "Organist" },
  groupPhotoAlt: "The general partners of Bach Square Ventures",
  portraitAlt: "Portrait of {name}",
};
