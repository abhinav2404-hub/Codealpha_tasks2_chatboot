export interface FaqEntry {
  category: 'Project' | 'LinkedIn';
  question: string;
  answer: string;
  keywords: string[];
  paraphrases: string[];
}

export const CODEALPHA_FAQS: FaqEntry[] = [
  {
    category: 'Project',
    question: 'How many tasks do I need to complete in the CodeAlpha AI internship?',
    answer:
      'You must complete 2 or 3 out of the 4 assigned AI tasks to qualify for the internship certificate. Completing only 1 task is not enough for the certificate.',
    keywords: ['tasks', 'complete', 'certificate', 'minimum', 'count'],
    paraphrases: [
      'how many projects do i gotta finish for the certificate',
      'minimum number of tasks required',
      'is 2 tasks enough or do i need 3',
    ],
  },
  {
    category: 'Project',
    question: 'Why is completing just one task not enough for the certificate?',
    answer:
      'Completing 1 task is not enough because the program requires completing 2 or 3 out of the 4 AI tasks for the certificate. Any additional evaluation details are shared by the CodeAlpha team.',
    keywords: ['one', 'task', 'enough', 'certificate', 'requirement'],
    paraphrases: [
      'can i get my certificate after doing only 1 task',
      'why cant i submit just one project',
      'is one task sufficient to pass',
    ],
  },
  {
    category: 'Project',
    question: 'What are the four AI tasks assigned in the CodeAlpha internship?',
    answer:
      'The four AI tasks are: (1) Language Translation Tool, (2) FAQ Chatbot, (3) Music Generation with AI, and (4) Object Detection and Tracking. You need to complete 2 or 3 of these 4 tasks.',
    keywords: ['four', 'tasks', 'ai', 'projects', 'list'],
    paraphrases: [
      'what are the 4 ai tasks',
      'which projects are given in the ai internship',
      'list all codealpha ai internship tasks',
    ],
  },
  {
    category: 'Project',
    question: 'What is required for the Language Translation Tool task?',
    answer:
      'The Language Translation Tool task requires using translation APIs. You also need to upload the complete source code, a README, and a requirements file to GitHub.',
    keywords: ['language', 'translation', 'tool', 'apis', 'task'],
    paraphrases: [
      'how do i build the language translator project',
      'what does task 1 language translation require',
      'requirements for translation tool task',
    ],
  },
  {
    category: 'Project',
    question: 'What is required to build the FAQ Chatbot task?',
    answer:
      'The FAQ Chatbot task requires using NLTK or spaCy in Python. Make sure to upload your complete source code, README, and requirements file to GitHub.',
    keywords: ['faq', 'chatbot', 'nltk', 'spacy', 'task'],
    paraphrases: [
      'what libraries do i need for the faq chatbot',
      'how to make the chatbot project',
      'requirements for task 2 faq bot',
    ],
  },
  {
    category: 'Project',
    question: 'What is required for the Music Generation with AI task?',
    answer:
      'The Music Generation with AI task requires using music21 and an LSTM model. Upload your complete source code, README, and requirements file to GitHub.',
    keywords: ['music', 'generation', 'music21', 'lstm', 'task'],
    paraphrases: [
      'what tools are needed for music generation with ai',
      'how does the ai music generator task work',
      'do i need lstm and music21 for task 3',
    ],
  },
  {
    category: 'Project',
    question: 'What is required for the Object Detection and Tracking task?',
    answer:
      'The Object Detection and Tracking task requires OpenCV with YOLO and SORT. Upload your complete source code, README, and requirements file to GitHub.',
    keywords: ['object', 'detection', 'tracking', 'opencv', 'yolo'],
    paraphrases: [
      'what does the object detection task need',
      'how to build object detection and tracking with sort',
      'requirements for yolo opencv task',
    ],
  },
  {
    category: 'Project',
    question: 'What is the GitHub repository naming rule for CodeAlpha projects?',
    answer:
      'You must name each GitHub repository using the format CodeAlpha_ProjectName. For example, you can name your chatbot repository CodeAlpha_FAQChatbot.',
    keywords: ['github', 'repository', 'naming', 'rule', 'codealpha_projectname'],
    paraphrases: [
      'how should i name my github repo',
      'what is the repo naming format',
      'give an example of github repository name',
    ],
  },
  {
    category: 'Project',
    question: 'What files must be uploaded to my GitHub repository?',
    answer:
      'You must upload your complete source code, a README file, and a requirements file to your GitHub repository. Make sure all three are included for every project you submit.',
    keywords: ['upload', 'github', 'readme', 'requirements', 'code'],
    paraphrases: [
      'what should i put inside my github repo',
      'do i need a readme and requirements.txt',
      'which files are mandatory on github',
    ],
  },
  {
    category: 'Project',
    question: 'What is the time frame and deadline for submitting internship tasks?',
    answer:
      'The exact time frame and submission deadlines are shared in the WhatsApp group by the CodeAlpha team. Check the WhatsApp group messages for your batch dates.',
    keywords: ['timeframe', 'deadline', 'schedule', 'dates', 'whatsapp'],
    paraphrases: [
      'when is the final submission deadline',
      'how much time do i have to finish the tasks',
      'where can i check my batch due date',
    ],
  },
  {
    category: 'Project',
    question: 'What should I do if I am stuck on a task or running late?',
    answer:
      'If you are stuck or running late, reach out to the CodeAlpha team via services@codealpha.tech, +91 9336576683, or the WhatsApp group. Any options or extensions for late work are shared by the CodeAlpha team.',
    keywords: ['stuck', 'late', 'deadline', 'help', 'contact'],
    paraphrases: [
      'what if i miss the deadline',
      'who helps if i get stuck in my code',
      'can i submit late if i have an issue',
    ],
  },
  {
    category: 'Project',
    question: 'How and where do I submit my completed internship tasks?',
    answer:
      'You must submit your completed work using the submission form shared in the WhatsApp group by the CodeAlpha team. Exact form instructions and fields are shared in the WhatsApp group.',
    keywords: ['submit', 'submission', 'form', 'whatsapp', 'tasks'],
    paraphrases: [
      'where do i submit my completed tasks',
      'how to send my github links to codealpha',
      'where is the project submission form',
    ],
  },
  {
    category: 'Project',
    question: 'How do I receive my internship certificate and Letter of Recommendation?',
    answer:
      'You need to complete 2 or 3 of the 4 tasks and follow the GitHub, LinkedIn, and submission requirements. Exact rules and delivery timelines for the certificate and letter of recommendation are shared by the CodeAlpha team.',
    keywords: ['certificate', 'letter', 'recommendation', 'lor', 'eligible'],
    paraphrases: [
      'when will i get my certificate and lor',
      'how to qualify for letter of recommendation',
      'what is required to earn the codealpha certificate',
    ],
  },
  {
    category: 'Project',
    question: 'Does CodeAlpha provide placement support after the internship?',
    answer:
      'Yes, CodeAlpha provides placement support as part of the program. Exact details about placement support and eligibility are shared by the CodeAlpha team.',
    keywords: ['placement', 'support', 'job', 'career', 'internship'],
    paraphrases: [
      'is there placement assistance after completing tasks',
      'does codealpha help with jobs',
      'do i get placement support',
    ],
  },
  {
    category: 'Project',
    question: 'What are the official contact details for CodeAlpha support?',
    answer:
      'You can contact CodeAlpha through www.codealpha.tech, email services@codealpha.tech, or call +91 9336576683. Updates and forms are also shared in the WhatsApp group by the CodeAlpha team.',
    keywords: ['contact', 'email', 'phone', 'website', 'support'],
    paraphrases: [
      'how do i contact codealpha',
      'what is the support email and phone number',
      'give me codealpha website and helpline',
    ],
  },
  {
    category: 'LinkedIn',
    question: 'Do I need to share my internship status on LinkedIn and tag @CodeAlpha?',
    answer:
      'Yes, you need to share your CodeAlpha internship status on LinkedIn and tag @CodeAlpha. Any extra formatting instructions are shared by the CodeAlpha team.',
    keywords: ['linkedin', 'status', 'share', 'tag', 'codealpha'],
    paraphrases: [
      'should i post my internship start on linkedin',
      'do i have to tag codealpha when sharing my status',
      'is posting internship status on linkedin required',
    ],
  },
  {
    category: 'LinkedIn',
    question: 'Do I need to post a video explanation of each project on LinkedIn?',
    answer:
      'Yes, you must post a video explanation of each project on LinkedIn along with its GitHub repository link and tag @CodeAlpha. Specific instructions are shared by the CodeAlpha team.',
    keywords: ['video', 'explanation', 'project', 'linkedin', 'github'],
    paraphrases: [
      'is a project demo video mandatory on linkedin',
      'do i have to record a video for every task',
      'must i include github link with linkedin video',
    ],
  },
  {
    category: 'LinkedIn',
    question: 'What should I say in my LinkedIn project explanation video?',
    answer:
      'Explain what your project does and which required tools you used (such as translation APIs, NLTK or spaCy, music21 and LSTM, or OpenCV with YOLO and SORT). Any specific talking points required are shared by the CodeAlpha team.',
    keywords: ['say', 'video', 'explain', 'tools', 'demo'],
    paraphrases: [
      'what do i talk about in the demo video',
      'what should i speak while recording my project',
      'how to explain my codealpha project in video',
    ],
  },
  {
    category: 'LinkedIn',
    question: 'How long should the LinkedIn project video be?',
    answer:
      'No fixed video length is specified here; any required video duration is shared in the WhatsApp group or by the CodeAlpha team. Keep your walkthrough clear and focused on explaining your project.',
    keywords: ['long', 'length', 'duration', 'video', 'time'],
    paraphrases: [
      'what is the ideal video duration for linkedin',
      'how many minutes should the project video be',
      'is there a time limit on the demo video',
    ],
  },
  {
    category: 'LinkedIn',
    question: 'What should I show on screen in my LinkedIn project video?',
    answer:
      'Show your project working and briefly explain your implementation so viewers can follow your demo. Any specific screen-recording rules are shared by the CodeAlpha team.',
    keywords: ['show', 'screen', 'recording', 'demo', 'video'],
    paraphrases: [
      'what do i display in the linkedin video',
      'should i show my code or just the running app',
      'what needs to be visible in the project recording',
    ],
  },
  {
    category: 'LinkedIn',
    question: 'How do I tag a company page like @CodeAlpha in a LinkedIn post?',
    answer:
      'In the LinkedIn post editor, type @CodeAlpha without spaces and select the CodeAlpha company page from the dropdown list. Make sure the tag turns bold and clickable before posting.',
    keywords: ['tag', 'company', 'page', 'mention', 'codealpha'],
    paraphrases: [
      'how to mention codealpha on linkedin',
      'how do you tag a company in a linkedin post',
      'steps to tag @codealpha properly',
    ],
  },
  {
    category: 'LinkedIn',
    question: 'Do I need one LinkedIn post per project or one combined post?',
    answer:
      'You need to post a video explanation of each project with its GitHub link and tag @CodeAlpha. Whether a combined post is accepted instead is shared in the WhatsApp group or by the CodeAlpha team.',
    keywords: ['one', 'post', 'per', 'project', 'combined'],
    paraphrases: [
      'can i put all projects in one linkedin post',
      'should i make separate posts for each task',
      'one post per task or single combined post',
    ],
  },
  {
    category: 'LinkedIn',
    question: 'What are good hashtags to use in my CodeAlpha LinkedIn post?',
    answer:
      'Good hashtags to use include #CodeAlpha, #ArtificialIntelligence, #MachineLearning, #Python, and #Internship. Check the WhatsApp group for any official hashtags shared by the CodeAlpha team.',
    keywords: ['hashtags', 'linkedin', 'post', 'tags', 'codealpha'],
    paraphrases: [
      'which hashtags should i add to my post',
      'best hashtags for codealpha ai internship',
      'give me hashtags for my project post',
    ],
  },
  {
    category: 'LinkedIn',
    question: 'What should I write in the caption of my LinkedIn project post?',
    answer:
      'In your caption, mention your AI internship project, tag @CodeAlpha, include your GitHub repository link, and add relevant hashtags. Any required caption template is shared by the CodeAlpha team.',
    keywords: ['caption', 'write', 'post', 'description', 'text'],
    paraphrases: [
      'how do i write the linkedin post caption',
      'what text should go in my project post',
      'sample caption for codealpha linkedin video',
    ],
  },
  {
    category: 'LinkedIn',
    question: 'Where should I put the GitHub link in my LinkedIn post?',
    answer:
      'Include your GitHub repository link directly in the LinkedIn post caption so it is easy to access. If the team prefers another placement, that instruction is shared by the CodeAlpha team.',
    keywords: ['where', 'github', 'link', 'caption', 'post'],
    paraphrases: [
      'should github link be in caption or comments',
      'where do i paste my repo url on linkedin',
      'where to add github link in linkedin post',
    ],
  },
  {
    category: 'LinkedIn',
    question: 'How do I make my GitHub repository public for LinkedIn and submission?',
    answer:
      'Open your repository on GitHub, go to Settings, scroll to Danger Zone, click Change repository visibility, and choose Make public. Your repository should be public so the CodeAlpha team and LinkedIn viewers can open your link.',
    keywords: ['public', 'github', 'repository', 'visibility', 'settings'],
    paraphrases: [
      'how to change private repo to public',
      'does my github repo have to be public',
      'steps to make github repository public',
    ],
  },
  {
    category: 'LinkedIn',
    question: 'What happens if I skip the LinkedIn post and video step?',
    answer:
      'Posting your project video explanations with the GitHub link and tagging @CodeAlpha on LinkedIn is part of the internship requirements. The exact consequences of skipping this step are shared by the CodeAlpha team.',
    keywords: ['skip', 'linkedin', 'step', 'requirements', 'post'],
    paraphrases: [
      'is linkedin posting compulsory',
      'what if i do not post on linkedin',
      'can i get certificate without linkedin video',
    ],
  },
  {
    category: 'LinkedIn',
    question: 'How should I share my internship status on LinkedIn when starting?',
    answer:
      'Create a LinkedIn post announcing your CodeAlpha AI internship status and tag @CodeAlpha. Any specific guidelines for your status update are shared by the CodeAlpha team.',
    keywords: ['status', 'internship', 'announce', 'start', 'linkedin'],
    paraphrases: [
      'how to announce starting my codealpha internship',
      'what to post for my internship status on linkedin',
      'do i share internship status and tag codealpha',
    ],
  },
  {
    category: 'LinkedIn',
    question: 'How do I copy my LinkedIn post link for the submission form?',
    answer:
      'Open your published LinkedIn post, click the three-dots icon on the post, and select Copy link to post. Whether LinkedIn post links are needed in the submission form is shared in the WhatsApp group by the CodeAlpha team.',
    keywords: ['copy', 'post', 'link', 'url', 'submission'],
    paraphrases: [
      'how to get the url of my linkedin post',
      'where do i find my linkedin post link to submit',
      'how to share linkedin post link in form',
    ],
  },
  {
    category: 'LinkedIn',
    question: 'What should I do if @CodeAlpha does not show up when tagging on LinkedIn?',
    answer:
      'Follow the CodeAlpha LinkedIn page first, then type @CodeAlpha slowly in the post editor to load the dropdown. If tagging still fails, ask in the WhatsApp group or contact services@codealpha.tech as shared by the CodeAlpha team.',
    keywords: ['tagging', 'issue', 'dropdown', 'codealpha', 'linkedin'],
    paraphrases: [
      'why cant i tag codealpha on linkedin',
      '@codealpha not showing in linkedin tag list',
      'fix company tag not appearing on linkedin',
    ],
  },
];

const CONTRACTIONS: Record<string, string> = {
  "aren't": 'are not',
  "can't": 'cannot',
  "couldn't": 'could not',
  "didn't": 'did not',
  "doesn't": 'does not',
  "don't": 'do not',
  gonna: 'going to',
  gotta: 'got to',
  "hadn't": 'had not',
  "hasn't": 'has not',
  "haven't": 'have not',
  "how's": 'how is',
  "i'd": 'i would',
  "i'll": 'i will',
  "i'm": 'i am',
  "i've": 'i have',
  "isn't": 'is not',
  "it's": 'it is',
  "let's": 'let us',
  "shouldn't": 'should not',
  "that's": 'that is',
  "there's": 'there is',
  "they're": 'they are',
  "wasn't": 'was not',
  "we're": 'we are',
  "weren't": 'were not',
  "what's": 'what is',
  "where's": 'where is',
  "who's": 'who is',
  "won't": 'will not',
  "wouldn't": 'would not',
  "you'll": 'you will',
  "you're": 'you are',
  "you've": 'you have',
};

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'he',
  'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the', 'to', 'was', 'were',
  'will', 'with', 'i', 'me', 'my', 'you', 'your', 'we', 'they', 'this', 'or',
  'if', 'into', 'do', 'does', 'did', 'am', 'can', 'could', 'should', 'would',
  'what', 'which', 'who', 'whom', 'how', 'when', 'where', 'why', 'about', 'so',
]);

function lightLemmatize(token: string): string {
  if (token.length > 4 && token.endsWith('ies')) return `${token.slice(0, -3)}y`;
  if (token.length > 4 && token.endsWith('ing')) return token.slice(0, -3);
  if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) return token.slice(0, -1);
  return token;
}

function preprocess(text: string): string[] {
  let clean = text.toLowerCase().trim();
  for (const [contraction, expanded] of Object.entries(CONTRACTIONS)) {
    const regex = new RegExp(`\\b${contraction.replace("'", "\\'")}\\b`, 'g');
    clean = clean.replace(regex, expanded);
  }
  clean = clean.replace(/[^a-z0-9\s]/g, ' ');
  return clean
    .split(/\s+/)
    .filter(Boolean)
    .filter((t) => !STOP_WORDS.has(t))
    .map(lightLemmatize);
}

function toNgrams(tokens: string[]): string[] {
  const ngrams = [...tokens];
  for (let i = 0; i < tokens.length - 1; i++) {
    ngrams.push(`${tokens[i]} ${tokens[i + 1]}`);
  }
  return ngrams;
}

const docsTokens = CODEALPHA_FAQS.map((faq) => {
  const q = preprocess(faq.question);
  const p = preprocess(faq.paraphrases.join(' '));
  const k = preprocess(faq.keywords.join(' '));
  const a = preprocess(faq.answer);
  return toNgrams([...q, ...q, ...q, ...p, ...k, ...a]);
});

const docFreq = new Map<string, number>();
docsTokens.forEach((tokens) => {
  new Set(tokens).forEach((term) => {
    docFreq.set(term, (docFreq.get(term) || 0) + 1);
  });
});

function toTfIdf(tokens: string[]): Map<string, number> {
  const tf = new Map<string, number>();
  tokens.forEach((t) => tf.set(t, (tf.get(t) || 0) + 1));
  const vec = new Map<string, number>();
  const n = docsTokens.length;
  tf.forEach((count, term) => {
    const df = docFreq.get(term) || 0;
    const idf = Math.log((1 + n) / (1 + df)) + 1;
    vec.set(term, count * idf);
  });
  return vec;
}

function cosineSim(v1: Map<string, number>, v2: Map<string, number>): number {
  let dot = 0;
  let norm1 = 0;
  let norm2 = 0;
  v1.forEach((val, key) => {
    norm1 += val * val;
    if (v2.has(key)) dot += val * (v2.get(key) || 0);
  });
  v2.forEach((val) => {
    norm2 += val * val;
  });
  if (norm1 === 0 || norm2 === 0) return 0;
  return dot / (Math.sqrt(norm1) * Math.sqrt(norm2));
}

const docVectors = docsTokens.map(toTfIdf);

export function findTopFaqMatches(query: string) {
  const tokens = toNgrams(preprocess(query));
  if (tokens.length === 0) {
    return CODEALPHA_FAQS.slice(0, 3).map((faq) => ({ faq, score: 0 }));
  }
  const qVec = toTfIdf(tokens);
  return CODEALPHA_FAQS.map((faq, idx) => ({
    faq,
    score: cosineSim(qVec, docVectors[idx]),
  }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
