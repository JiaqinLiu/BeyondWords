// Sample data settings. Drawings: assets/samples/drawings/NN.*, notes: assets/samples/notes/NN.js (see README.md).
window.BW_SAMPLE = {
  drawingsReady: true,
  drawingCount: 57,
  drawingFolder: "assets/samples/drawings",
  notesFolder: "assets/samples/notes",
  drawingFiles: {"01": "01.jpg", "02": "02.jpg", "03": "03.jpg", "04": "04.webp", "05": "05.jpg", "06": "06.jpg", "07": "07.webp", "08": "08.jpg", "09": "09.jpg", "10": "10.jpg", "11": "11.jpg", "12": "12.jpg", "13": "13.jpg", "14": "14.jpg", "15": "15.webp", "16": "16.jpg", "17": "17.jpg", "18": "18.jpg", "19": "19.webp", "20": "20.jpg", "21": "21.jpg", "22": "22.jpg", "23": "23.jpg", "24": "24.jpg", "25": "25.jpg", "26": "26.jpg", "27": "27.jpg", "28": "28.webp", "29": "29.jpg", "30": "30.jpg", "31": "31.jpg", "32": "32.jpg", "33": "33.jpg", "34": "34.jpg", "35": "35.jpg", "36": "36.jpg", "37": "37.jpg", "38": "38.jpg", "39": "39.webp", "40": "40.jpg", "41": "41.jpg", "42": "42.jpg", "43": "43.jpg", "44": "44.webp", "45": "45.jpg", "46": "46.webp", "47": "47.jpg", "48": "48.jpg", "49": "49.jpg", "50": "50.webp", "51": "51.jpg", "52": "52.webp", "53": "53.jpg", "54": "54.jpg", "55": "55.webp", "56": "56.jpg", "57": "57.jpg"},
  drawingExts: ["jpg", "webp", "png", "jpeg"],
  lastDate: "2026-11-08T14:00",
  useDemoText: false,
  attentionMapIncludeNew: false,       // true = the Attention Map (Reflection beta) also counts the session just finished

  nextFocus: "the tiniest detail they add",

  colourHex: { blue: "#4F86C6", green: "#6DB56D", black: "#3A3A3A", grey: "#A9A9A9", red: "#D9534F",
               brown: "#9A6B4A", yellow: "#F2CF4A", orange: "#F09A3E", purple: "#9B72C4", pink: "#F2A1B8" },

  scenarios: {
    B: { drawing: [[4,5],[4,5],[4,5],[4,5],[4,5],[4,5],[4,5],[4,5],[4,5],[4,5],[4,5],[4,5],[4,5],[4,5],[4,5],[4,5],[4,5],[3,4],[3,4],[3,4]],
         chat:    [[4,3],[4,3],[4,3],[4,3],[4,3],[4,3],[4,3],[4,3],[4,3],[4,3],[4,3],[4,3],[4,3],[4,3],[4,3],[4,3],[4,3],[4,3],[4,3],[4,3]] },
    few: { keep: 2 }
  },

  sessions: [
    {
      id: 1, paper: [297, 210],
      notes: [
        { text: "Chose the card with the single dot and stared at it for a while." },
        { text: "Drew one small circle around the dot and said it was done." }
      ],
      afterwards: ["First try. Very short, but nobody got upset."],
      scores: { parent: { drawing: 3, chat: 4 }, child: { drawing: 3, chat: 4 } },
      colours: [["black", 62], ["grey", 20], ["blue", 9], ["brown", 5], ["red", 4]], coverage: 8
    },
    {
      id: 2, paper: [210, 210],
      notes: [
        { text: "Picked the square card because it looked like a window." },
        { text: "Drew a face looking out of the window." }
      ],
      afterwards: [],
      scores: { parent: { drawing: 3, chat: 3 }, child: { drawing: 3, chat: 3 } },
      colours: [["black", 48], ["blue", 22], ["grey", 14], ["yellow", 9], ["brown", 7]], coverage: 15
    },
    {
      id: 3, paper: [297, 167],
      notes: [
        { text: "Wanted the small paper and drew very fast." },
        { text: "Made three suns in a row, all yellow." }
      ],
      afterwards: ["Short again, but asked to do it next week."],
      scores: { parent: { drawing: 4, chat: 4 }, child: { drawing: 3, chat: 4 } },
      colours: [["yellow", 52], ["orange", 18], ["black", 14], ["blue", 9], ["green", 7]], coverage: 26
    },
    {
      id: 4, paper: [297, 210],
      notes: [
        { text: "Followed the long line slowly with a finger first." },
        { text: "The line became a river with a bridge." },
        { text: "Did not want to explain the bridge." }
      ],
      afterwards: [],
      scores: { parent: { drawing: 4, chat: 3 }, child: { drawing: 3, chat: 3 } },
      colours: [["blue", 44], ["brown", 20], ["green", 18], ["black", 12], ["grey", 6]], coverage: 33
    },
    {
      id: 5, paper: [210, 297],
      notes: [
        { text: "Held the paper upright and drew a rocket." },
        { text: "Counted down from ten before drawing the fire." }
      ],
      afterwards: ["The countdown made both of us laugh."],
      scores: { parent: { drawing: 4, chat: 4 }, child: { drawing: 4, chat: 4 } },
      colours: [["red", 30], ["orange", 26], ["grey", 20], ["black", 14], ["blue", 10]], coverage: 38
    },
    {
      id: 6, paper: [297, 210],
      notes: [
        { text: "Looked at all the cards and could not choose for a long time." },
        { text: "Drew a small dog in the corner, then stopped." }
      ],
      afterwards: [],
      scores: { parent: { drawing: 4, chat: 3 }, child: { drawing: 2, chat: 3 } },
      colours: [["brown", 46], ["black", 28], ["grey", 12], ["green", 8], ["yellow", 6]], coverage: 12
    },
    {
      id: 7, paper: [280, 210],
      notes: [
        { text: "Turned the zigzag card into a crown." },
        { text: "Coloured every point of the crown a different colour." },
        { text: "Put the crown drawing on the fridge right away." }
      ],
      afterwards: [],
      scores: { parent: { drawing: 4, chat: 4 }, child: { drawing: 4, chat: 4 } },
      colours: [["yellow", 30], ["purple", 24], ["red", 20], ["blue", 16], ["green", 10]], coverage: 41
    },
    {
      id: 8, paper: [148, 105],
      notes: [
        { text: "Drew rain falling on a tiny house." },
        { text: "Pressed softly and used only blue." }
      ],
      afterwards: ["Quiet day. Seemed tired."],
      scores: { parent: { drawing: 3, chat: 3 }, child: { drawing: 3, chat: 3 } },
      colours: [["blue", 70], ["grey", 14], ["black", 8], ["brown", 5], ["green", 3]], coverage: 19
    },
    {
      id: 9, paper: [297, 210],
      notes: [
        { text: "Chose the card with the single dot and stared at it for a while." },
        { text: "Drew one small circle around the dot and said it was done." }
      ],
      afterwards: ["Back after the summer break. Short, but easy."],
      scores: { parent: { drawing: 3, chat: 4 }, child: { drawing: 3, chat: 4 } },
      colours: [["black", 62], ["grey", 20], ["blue", 9], ["brown", 5], ["red", 4]], coverage: 8
    },
    {
      id: 10, paper: [297, 210],
      notes: [
        { text: "Picked the wavy line and followed it with a finger before drawing." },
        { text: "The wave became a road with one red car." },
        { text: "Answered my questions with one word each." }
      ],
      afterwards: [],
      scores: { parent: { drawing: 4, chat: 4 }, child: { drawing: 3, chat: 4 } },
      colours: [["red", 34], ["black", 30], ["yellow", 16], ["blue", 12], ["green", 8]], coverage: 21
    },
    {
      id: 11, paper: [210, 210],
      notes: [
        { text: "Liked the square paper and turned it around several times." },
        { text: "Drew a tree in each corner and left the middle empty." }
      ],
      afterwards: [],
      scores: { parent: { drawing: 3, chat: 4 }, child: { drawing: 3, chat: 4 } },
      colours: [["green", 48], ["brown", 26], ["black", 12], ["yellow", 8], ["orange", 6]], coverage: 30
    },
    {
      id: 12, paper: [210, 297],
      notes: [
        { text: "Held the paper upright and drew a very tall tower." },
        { text: "Counted the windows out loud while drawing them." },
        { text: "Smiled when the tower reached the top edge." }
      ],
      afterwards: ["The counting was new. Maybe numbers are a way in."],
      scores: { parent: { drawing: 4, chat: 4 }, child: { drawing: 4, chat: 4 } },
      colours: [["purple", 36], ["pink", 22], ["blue", 20], ["black", 14], ["grey", 8]], coverage: 44
    },
    {
      id: 13, paper: [297, 167],
      notes: [
        { text: "The small paper was finished quickly, then asked for another one." },
        { text: "Drew a cat sleeping under a table." }
      ],
      afterwards: [],
      scores: { parent: { drawing: 3, chat: 4 }, child: { drawing: 4, chat: 4 } },
      colours: [["brown", 40], ["green", 22], ["yellow", 18], ["black", 12], ["blue", 8]], coverage: 52
    },
    {
      id: 14, paper: [297, 210],
      notes: [
        { text: "Looked at the cards for a long time before choosing the curved line." },
        { text: "Pressed very hard with the black marker, the paper almost tore." },
        { text: "Did not want to talk while drawing, turned the paper away from me." }
      ],
      afterwards: ["I expected this to be fun for both of us. It felt more like a test today."],
      scores: { parent: { drawing: 5, chat: 4 }, child: { drawing: 2, chat: 4 } },
      colours: [["black", 70], ["grey", 15], ["red", 8], ["brown", 4], ["blue", 3]], coverage: 18
    },
    {
      id: 15, paper: [210, 297],
      notes: [
        { text: "Turned the curved line into a snail, then added a small house on its back." },
        { text: "Chose green first, then covered most of it with blue." },
        { text: "Asked me twice if the snail looked right." }
      ],
      afterwards: [],
      scores: { parent: { drawing: 4, chat: 4 }, child: { drawing: 3, chat: 4 } },
      colours: [["blue", 46], ["green", 28], ["brown", 12], ["yellow", 8], ["black", 6]], coverage: 35
    },
    {
      id: 16, paper: [148, 105],
      notes: [
        { text: "Started in the bottom corner and kept the drawing very small." },
        { text: "Blue again for the water, with tiny fish along the edge of the paper." },
        { text: "Stopped suddenly and said the fish were finished." },
        { text: "Hummed quietly the whole time." }
      ],
      afterwards: ["Talking about the fish was easier than talking about school."],
      scores: { parent: { drawing: 3, chat: 3 }, child: { drawing: 2, chat: 2 } },
      colours: [["blue", 52], ["orange", 16], ["green", 14], ["black", 10], ["yellow", 8]], coverage: 22
    },
    {
      id: 17, paper: [280, 210],
      notes: [
        { text: "Picked the zigzag card straight away and laughed at it." },
        { text: "The zigzag became mountains, with a long road going up to a house." },
        { text: "Paused before colouring the house, then left it white." },
        { text: "Reached for blue first again, before even looking at the other pens.", focus: "the colour they reach for first" }
      ],
      afterwards: [],
      scores: { parent: { drawing: 4, chat: 4 }, child: { drawing: 3, chat: 3 } },
      colours: [["blue", 34], ["grey", 26], ["green", 20], ["brown", 12], ["red", 8]], coverage: 48
    },
    {
      id: 18, paper: [297, 210],
      notes: [
        { text: "Told me a story about the dragon while drawing its long tail." },
        { text: "Used orange and yellow for the fire, pressing softly this time." },
        { text: "Started right in the middle of the paper and filled almost all of it.", focus: "where on the paper they start" }
      ],
      afterwards: ["The dragon story kept going at dinner.", "Bigger paper next time?"],
      scores: { parent: { drawing: 4, chat: 5 }, child: { drawing: 4, chat: 4 } },
      colours: [["orange", 38], ["yellow", 24], ["red", 18], ["brown", 12], ["purple", 8]], coverage: 82
    },
    {
      id: 19, paper: [210, 297],
      notes: [
        { text: "Drew our house with every window a different colour." },
        { text: "Added the dragon from last week on the roof, very small." },
        { text: "Showed me the drawing before it was finished, which is new." },
        { text: "Paused at the door and asked who should stand there, then drew both of us.", focus: "the moment they pause" }
      ],
      afterwards: [],
      scores: { parent: { drawing: 4, chat: 5 }, child: { drawing: 4, chat: 4 } },
      colours: [["red", 22], ["yellow", 21], ["blue", 20], ["green", 19], ["purple", 18]], coverage: 64
    },
    {
      id: 20, paper: [297, 167],
      notes: [
        { text: "Chose the spiral card and turned it into a shell on a blue beach." },
        { text: "Talked the whole time about the story of the shell and who lives inside." },
        { text: "Mixed blue and green for the water, with orange fish near the edge." },
        { text: "Put the pen down, looked for a while, added one more tiny fish and said done.", focus: "how they decide they're finished" }
      ],
      afterwards: ["We both laughed a lot today."],
      scores: { parent: { drawing: 5, chat: 4 }, child: { drawing: 5, chat: 4 } },
      colours: [["blue", 40], ["green", 26], ["orange", 16], ["yellow", 10], ["pink", 8]], coverage: 71
    }
  ]
};
