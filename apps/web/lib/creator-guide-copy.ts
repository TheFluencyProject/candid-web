// Copy for joincandid.co/creator-guide (the creator guide the tutor dashboard links to). Moved off
// Notion 2026-11-29: English and Korean are the Notion pages' text, only typos fixed. Each section
// is one sub-page at /creator-guide/{id}, like the Notion sub-pages. Every other locale shows English.
//
// Inline markup in any string: **bold**, *italic*, [label](href). "#id" hrefs link to that sub-page.

export type GuideBlock =
  | { h3: string } // a heading inside a section ("# " in Notion)
  | { h4: string } // a smaller heading ("### " in Notion)
  | { p: string }
  | { ol: string[] }
  | { ul: string[] }
  | { callout: string; body: GuideBlock[] } // callout = its emoji icon
  | { img: GuideImage }
  | { side: { body: GuideBlock[]; img: GuideImage } } // text with a phone screenshot beside it
  | { gallery: GuideImage[] };

export type GuideImage = { src: string; width: number; height: number; alt: string; caption?: string };

export type GuideSection = { id: string; icon: string; title: string; blocks: GuideBlock[] };

export type GuideDoc = {
  meta_title: string;
  title: string;
  intro: string;
  last_updated: string;
  groups: { title: string; sections: GuideSection[] }[];
  footer: string;
};

const PHONE = { width: 600, height: 1305 };
const IMG = {
  comment_cta: { src: "/creator-guide/comment-cta.webp", width: 1200, height: 858 },
  link_confirm: { src: "/creator-guide/link-confirm.webp", ...PHONE },
  onboarding_question: { src: "/creator-guide/onboarding-question.webp", ...PHONE },
  onboarding_more: { src: "/creator-guide/onboarding-more.webp", ...PHONE },
  onboarding_search: { src: "/creator-guide/onboarding-search.webp", ...PHONE },
  // YouTube examples: two creators who send viewers to Nebula from each video.
  yt_rll_video: { src: "/creator-guide/yt-rll-video.webp", width: 600, height: 655 },
  yt_rll_links: { src: "/creator-guide/yt-rll-links.webp", width: 600, height: 655 },
  yt_rll_ad: { src: "/creator-guide/yt-rll-ad.webp", width: 600, height: 655 },
  yt_pt_video: { src: "/creator-guide/yt-pt-video.webp", width: 600, height: 661 },
  yt_pt_links: { src: "/creator-guide/yt-pt-links.webp", width: 600, height: 654 },
  yt_pt_ad: { src: "/creator-guide/yt-pt-ad.webp", width: 600, height: 660 },
};

const EN: GuideDoc = {
  meta_title: "Candid Creator Guide",
  title: "🎥 Candid Creator Guide",
  intro: "This document represents all you need to know about working with Candid as a creator. If we make any updates, we’ll make sure to let you know.",
  last_updated: "Last updated: 10/17/2026",
  groups: [
    {
      title: "Getting Started",
      sections: [
        {
          id: "account",
          icon: "👋",
          title: "Creating your Candid account",
          blocks: [
            {
              ol: [
                "Create your Candid Tutor account using the unique invite link from Adam",
                "Complete your Tutor profile in the dashboard.",
                "Create a student account in the Candid iOS app. This will allow you to see all of your lessons in the app and upload lessons from the app.",
              ],
            },
            { p: "Make sure you use the same Google or Apple login for both your Candid student and tutor account—this way you can access tutor-specific features in the app." },
          ],
        },
      ],
    },
    {
      title: "How to earn money with Candid",
      sections: [
        {
          id: "lessons",
          icon: "⭐",
          title: "Creating lessons on Candid",
          blocks: [
            { p: "Here is a 3 step process you should follow for creating lessons on Candid." },
            { h3: "1. Upload content to Candid Tutor dashboard ⬆️" },
            { p: "Content you share with Candid should be…" },
            {
              ol: [
                "spoken in 100% Korean in an easier way to understand.",
                "uploaded *without* captions—the app will add its own interactive captions.",
              ],
            },
            { p: "You may upload content either from the web dashboard, or the Candid iOS app (tutors have a special upload button)." },
            { h3: "2. Review the auto-generated captions ✅" },
            { p: "After uploading the video, you should review the captions & make any edits to them. We pass your video through AI to transcribe it, translate it into different languages, and choose key terms. However, it’s usually not 100% right—there are occasionally errors that need fixing." },
            { p: "After editing the captions, you can also customize their appearance for when you download the video. This should save you time when uploading to social media." },
            { h3: "3. Share the content on SNS with an invitation ✉️" },
            { p: "Ultimately, Candid is a way for you to turn your Korean content into recurring revenue when you invite your followers. When a student joins the app through your invitation, you’ll earn a significant portion of their subscription." },
            { p: "Therefore, adding a light invitation to your videos is the last step for you to earn money with Candid." },
            { p: "We share more details on how to invite your students on this next page, “[Inviting students to Candid](#inviting)”." },
          ],
        },
        {
          id: "inviting",
          icon: "✉️",
          title: "Inviting students to Candid",
          blocks: [
            { p: "Ultimately, Candid is a way for you to turn your Korean content into recurring revenue when you invite your followers. When a student joins the app through your invitation, you’ll earn a significant portion of their subscription if they find the app helpful & end up subscribing." },
            {
              callout: "💡",
              body: [
                { p: "Remember: you’re *not* asking your students to “download an app”. You’re offering them a better way to study with your content." },
                { p: "You don’t need to mention “Candid” or “app” in any of your invitations." },
              ],
            },
            {
              callout: "🤩",
              body: [
                { p: "We hope that you feel excited to invite your followers to Candid!" },
                { p: "Candid is something that will genuinely help them study more effectively than Instagram or YouTube alone. Plus, unlike most apps which are entirely paywalled, any student can use the Candid app for free, a little bit everyday." },
              ],
            },
            { p: "Below is a guide of how to invite your followers to the app." },
            { h3: "YouTube" },
            { p: "When sharing videos on YouTube, you can invite your students by:" },
            {
              ul: [
                "sharing the Candid lesson link in the description and/or comments",
                "briefly mentioning the link in your video",
              ],
            },
            { p: "You should share the link to the particular Candid lesson—NOT your general profile link. This will make the invitation feel more personalized to this particular lesson. (You can find this link at the top right of the lesson screen in the web dashboard)" },
            { h4: "Example Messages" },
            {
              ul: [
                "*For those who are studying with this video, check out the link below for free flashcards, quiz & speaking practice :)*",
                "*If you’d like to study with this video, here’s a free quiz, flashcards & speaking practice that goes along with it :)*",
                "*Here are some free study materials for this video like a quiz, flashcards & speaking practice :)*",
                "*This video is also available as a free lesson with flashcards, quiz & speaking practice :)*",
              ],
            },
            { h4: "Example Images" },
            { p: "These two YouTube creators invite their viewers to Nebula, a creator-based streaming service:" },
            { p: "**Link in the comments**" },
            {
              gallery: [
                { ...IMG.yt_pt_video, alt: "A YouTube video", caption: "1. The video" },
                { ...IMG.yt_pt_links, alt: "A pinned comment with a Nebula link to the full episode", caption: "2. A link in the pinned comment" },
                { ...IMG.yt_pt_ad, alt: "A Nebula ad with a QR code and link inside the video", caption: "3. A segment of the video where the creator talks about the service & invites the student" },
              ],
            },
            { p: "**Link in the description**" },
            {
              gallery: [
                { ...IMG.yt_rll_video, alt: "A YouTube video", caption: "1. The video" },
                { ...IMG.yt_rll_links, alt: "The video’s description, with Nebula links at the top", caption: "2. Links at the top of the description" },
                { ...IMG.yt_rll_ad, alt: "A Nebula ad with a QR code and link inside the video", caption: "3. A segment of the video where the creator talks about the service & invites the student" },
              ],
            },
            { h3: "Instagram & TikTok" },
            { p: "When sharing videos to Instagram or TikTok, you can invite your students by:" },
            {
              ul: [
                "mentioning “Reply with ___ for free ___” in the description, comments, or at the end of the video",
                "setting up an automation to automatically respond to them with the link (see “[Setting up TikTok & Instagram automations](#automations)” to get set up with Adam)",
              ],
            },
            { h4: "Example Messages" },
            {
              ul: [
                "*Comment “speak” for free speaking practice with this video*",
                "*Comment “listen” for more free listening practice like this*",
                "*Comment “study” for free study resources with this video*",
              ],
            },
            { h4: "Example Images" },
            { p: "This creator invites their followers to Ladder, a fitness app based around creators:" },
            { img: { ...IMG.comment_cta, alt: "A comment-to-DM invitation on Instagram: the call to action in the video and caption, then the automatic DM with the link" } },
            {
              callout: "💡",
              body: [
                { p: "NOTE: While Instagram supports comment-to-DM automations, TikTok only supports DM-to-DM automation." },
                {
                  ul: [
                    "On Instagram, CTAs should be “Comment ___ for…”",
                    "On TikTok, CTAs should be “DM me ___ for…”",
                  ],
                },
              ],
            },
            { h3: "Generally" },
            { p: "You are free to share your personal invite link, [joincandid.co/adam](https://joincandid.co/adam), wherever you’d like—SNS bio, linktree, with your students, etc." },
          ],
        },
      ],
    },
    {
      title: "Misc",
      sections: [
        {
          id: "automations",
          icon: "🤖",
          title: "Setting up TikTok & Instagram automations",
          blocks: [
            { p: "If you upload short-form content to Instagram and/or TikTok, you can create automations to automatically respond to comments & DMs. That way, after students watch your video, they can easily take action to study with it in Candid." },
            { p: "Adam can help you get setup on both of these on a call." },
            { h3: "Instagram" },
            { p: "For Instagram automations, we suggest using Manychat. If you already have a Manychat account, you’re free to use your own automations. If you don’t, Adam can set you up for an account." },
            { p: "We suggest simply creating one automation. It can contain one trigger word, like “speak”, and always send out the same link, your profile link ([joincandid.co/adam](https://joincandid.co/adam)). That way you don’t need to recreate this automation for each video—you can just set it up once so it works for all future uploads." },
            { h3: "TikTok" },
            { p: "To prepare your TikTok for automations, it will be easiest if you jump on a call with Adam so he can get you setup." },
          ],
        },
        {
          id: "payment",
          icon: "💰",
          title: "Payment",
          blocks: [
            { p: "Candid will pay you the previous month’s earnings on the first day of each month." },
            { p: "The payment threshold is $10, to account for transfer fees. This means you’ll be paid once your cumulative earnings reach $10." },
            { p: "You can see the payment breakdown of students in the Candid Tutor Dashboard. You can set up a payment method with Adam once your first payout is ready." },
          ],
        },
        {
          id: "attribution",
          icon: "✉️",
          title: "Attribution",
          blocks: [
            { p: "Attribution = How we know a student was invited by you." },
            { p: "We use 2 different approaches, both are listed below." },
            { p: "Note: All students invited by you are listed in the “Students” section on your Candid dashboard." },
            { h3: "1. Candid Invite Links" },
            {
              side: {
                body: [
                  { p: "Whenever a student taps on your invite link and then enters Candid, we will automatically detect this." },
                  { p: "This works for both your primary Candid Profile link ([joincandid.co/adam](https://joincandid.co/adam)), as well as any of your individual Candid Lesson links ([joincandid.co/adam/wuhb3o](https://joincandid.co/adam/wuhb3o)). (The individual Candid Lesson links are only relevant for YouTube videos)" },
                  { p: "We show the confirmation menu as seen on the right to confirm that students joined the app through your link." },
                ],
                img: { ...IMG.link_confirm, alt: "“Did Mia invite you to Candid?” with Yes and No buttons" },
              },
            },
            { h3: "2. Onboarding Question" },
            { p: "Even if a student does not join through your personal invite link for some reason, one of the first questions we ask every student is which tutor invited them." },
            { p: "We do our very best to make sure the students share which tutor invited them." },
            { p: "The screens look like below:" },
            {
              gallery: [
                { ...IMG.onboarding_question, alt: "Onboarding screen asking which tutor invited the student", caption: "One of the first screens in onboarding" },
                { ...IMG.onboarding_more, alt: "The full list of tutors", caption: "If they press the bottom button" },
                { ...IMG.onboarding_search, alt: "Searching the tutor list by name", caption: "When they search their tutor’s name" },
              ],
            },
          ],
        },
      ],
    },
  ],
  footer: "Note: if you ever have any issues, questions, ideas, etc—please let Adam know and we’ll be happy to try and help.",
};

const KO: GuideDoc = {
  meta_title: "Candid 크리에이터 가이드",
  title: "🎥 Candid 크리에이터 가이드",
  intro: "이 문서에는 크리에이터로서 Candid와 함께 일하는 데 필요한 모든 내용이 담겨 있어요. 업데이트가 있으면 꼭 알려드릴게요.",
  last_updated: "마지막 업데이트: 2026년 10월 17일",
  groups: [
    {
      title: "시작하기",
      sections: [
        {
          id: "account",
          icon: "👋",
          title: "Candid 계정 만들기",
          blocks: [
            {
              ol: [
                "아담에게 받은 전용 초대 링크로 Candid 튜터 계정을 만들어 주세요",
                "대시보드에서 튜터 프로필을 완성해 주세요: 프로필 사진, 이름, 소개, 링크, 그리고 개인 초대 링크에 쓰일 사용자 이름(username)",
                "Candid iOS 앱에서 학생 계정을 만들어 주세요. 앱에서 내 레슨을 모두 볼 수 있고, 앱에서 바로 레슨을 업로드할 수도 있어요.",
              ],
            },
            { p: "이미 Candid 계정을 만드셨다면, 학생 계정이 튜터 계정과 연동되도록 꼭 같은 로그인 방식(Apple 또는 Google)을 사용해 주세요." },
          ],
        },
      ],
    },
    {
      title: "Candid로 수익을 내는 방법",
      sections: [
        {
          id: "lessons",
          icon: "⭐",
          title: "Candid에서 레슨 만들기",
          blocks: [
            { p: "레슨을 만들 때마다 아래 3단계를 따라 주세요." },
            { h3: "1. Candid 튜터 대시보드에 콘텐츠 업로드하기 ⬆️" },
            { p: "Candid에 공유하는 콘텐츠는…" },
            {
              ol: [
                "100% 한국어로, 이해하기 쉽게 말해 주세요.",
                "자막 *없이* 업로드해 주세요. 앱이 자체 인터랙티브 자막을 추가해요.",
              ],
            },
            { p: "콘텐츠는 웹 대시보드나 Candid iOS 앱에서 업로드할 수 있어요 (튜터에게는 전용 업로드 버튼이 있어요)." },
            { h3: "2. 자동 생성된 자막 검토하기 ✅" },
            { p: "영상을 업로드한 후에는 자막을 검토하고 필요한 부분을 수정해 주세요. 영상은 AI를 거쳐 받아쓰기, 여러 언어로 번역, 핵심 표현 선정이 이루어져요. 하지만 보통 100% 정확하지는 않아서, 가끔 고쳐야 할 오류가 있어요." },
            { p: "자막을 수정한 후에는 영상을 다운로드할 때의 자막 디자인도 바꿀 수 있어요. 소셜 미디어에 올릴 때 시간을 아낄 수 있을 거예요." },
            { h3: "3. 초대 문구와 함께 SNS에 콘텐츠 공유하기 ✉️" },
            { p: "결국 Candid는 팔로워를 초대해서 내 한국어 콘텐츠를 꾸준한 수익으로 바꾸는 방법이에요. 학생이 내 초대로 앱에 가입하면, 그 학생 구독료의 상당 부분을 받게 돼요." },
            { p: "그래서 영상에 가벼운 초대 문구를 넣는 것이 Candid로 수익을 내는 마지막 단계예요." },
            { p: "학생을 초대하는 방법은 다음 페이지 “[Candid에 학생 초대하기](#inviting)”에서 자세히 알려드릴게요." },
          ],
        },
        {
          id: "inviting",
          icon: "✉️",
          title: "Candid에 학생 초대하기",
          blocks: [
            { p: "결국 Candid는 팔로워를 초대해서 내 한국어 콘텐츠를 꾸준한 수익으로 바꾸는 방법이에요. 학생이 내 초대로 앱에 가입하고, 앱이 도움이 된다고 느껴 구독하게 되면, 그 학생 구독료의 상당 부분을 받게 돼요." },
            {
              callout: "💡",
              body: [
                { p: "기억하세요: 학생들에게 “앱을 다운로드하라”고 부탁하는 게 *아니에요*. 내 콘텐츠로 더 잘 공부할 수 있는 방법을 제안하는 거예요." },
                { p: "초대 문구에 “Candid”나 “앱”이라는 말을 넣지 않아도 돼요." },
              ],
            },
            {
              callout: "🤩",
              body: [
                { p: "팔로워들을 Candid에 초대하는 게 즐거운 일이 되었으면 좋겠어요!" },
                { p: "Candid는 Instagram이나 YouTube만으로 공부할 때보다 학생들이 훨씬 효과적으로 공부하도록 진심으로 도와줘요. 게다가 대부분 유료 결제가 필요한 다른 앱들과 달리, Candid는 누구나 매일 조금씩 무료로 사용할 수 있어요." },
              ],
            },
            { p: "아래는 팔로워를 앱에 초대하는 방법 가이드예요." },
            { h3: "YouTube" },
            { p: "YouTube에 영상을 올릴 때는 이렇게 학생들을 초대할 수 있어요:" },
            {
              ul: [
                "설명란 및/또는 댓글에 Candid 레슨 링크 공유하기",
                "영상 안에서 링크를 짧게 언급하기",
              ],
            },
            { p: "일반 프로필 링크가 아니라 해당 Candid 레슨의 링크를 공유해 주세요. 그래야 이 레슨에 맞춘 초대처럼 느껴져요. (이 링크는 웹 대시보드의 레슨 화면 오른쪽 위에서 찾을 수 있어요)" },
            { h4: "예시 문구" },
            {
              ul: [
                "*For those who are studying with this video, check out the link below for free flashcards, quiz & speaking practice :)* (이 영상으로 공부하시는 분들은 아래 링크에서 무료 플래시카드, 퀴즈, 말하기 연습을 확인해 보세요 :))",
                "*If you’d like to study with this video, here’s a free quiz, flashcards & speaking practice that goes along with it :)* (이 영상으로 공부하고 싶다면, 함께 쓸 수 있는 무료 퀴즈, 플래시카드, 말하기 연습이 여기 있어요 :))",
                "*Here are some free study materials for this video like a quiz, flashcards & speaking practice :)* (이 영상을 위한 퀴즈, 플래시카드, 말하기 연습 같은 무료 학습 자료예요 :))",
                "*This video is also available as a free lesson with flashcards, quiz & speaking practice :)* (이 영상은 플래시카드, 퀴즈, 말하기 연습이 포함된 무료 레슨으로도 볼 수 있어요 :))",
              ],
            },
            { h4: "예시 이미지" },
            { p: "이 두 YouTube 크리에이터는 크리에이터 기반 스트리밍 서비스인 Nebula에 시청자를 초대하고 있어요:" },
            { p: "**댓글에 링크 넣기**" },
            {
              gallery: [
                { ...IMG.yt_pt_video, alt: "YouTube 영상", caption: "1. 영상" },
                { ...IMG.yt_pt_links, alt: "풀 에피소드 Nebula 링크가 있는 고정 댓글", caption: "2. 고정 댓글의 링크" },
                { ...IMG.yt_pt_ad, alt: "영상 속 QR 코드와 링크가 있는 Nebula 광고", caption: "3. 크리에이터가 서비스를 소개하고 학생을 초대하는 영상 속 구간" },
              ],
            },
            { p: "**설명란에 링크 넣기**" },
            {
              gallery: [
                { ...IMG.yt_rll_video, alt: "YouTube 영상", caption: "1. 영상" },
                { ...IMG.yt_rll_links, alt: "맨 위에 Nebula 링크가 있는 영상 설명란", caption: "2. 설명란 맨 위의 링크" },
                { ...IMG.yt_rll_ad, alt: "영상 속 QR 코드와 링크가 있는 Nebula 광고", caption: "3. 크리에이터가 서비스를 소개하고 학생을 초대하는 영상 속 구간" },
              ],
            },
            { h3: "Instagram & TikTok" },
            { p: "Instagram이나 TikTok에 영상을 올릴 때는 이렇게 학생들을 초대할 수 있어요:" },
            {
              ul: [
                "설명란, 댓글, 또는 영상 마지막에 “___라고 답하면 무료 ___” 같은 문구 넣기",
                "자동으로 링크를 보내주는 자동화 설정하기 (아담과 함께 설정하려면 “[TikTok & Instagram 자동화 설정하기](#automations)”를 참고하세요)",
              ],
            },
            { h4: "예시 문구" },
            {
              ul: [
                "*Comment “speak” for free speaking practice with this video* (“speak”라고 댓글 달면 이 영상으로 무료 말하기 연습)",
                "*Comment “listen” for more free listening practice like this* (“listen”이라고 댓글 달면 이런 무료 듣기 연습 더 받기)",
                "*Comment “study” for free study resources with this video* (“study”라고 댓글 달면 이 영상의 무료 학습 자료 받기)",
              ],
            },
            { h4: "예시 이미지" },
            { p: "이 크리에이터는 크리에이터 중심의 피트니스 앱 Ladder에 팔로워를 초대하고 있어요:" },
            { img: { ...IMG.comment_cta, alt: "Instagram 댓글 → DM 초대 예시: 영상과 설명란의 안내 문구, 그리고 링크가 담긴 자동 DM" } },
            {
              callout: "💡",
              body: [
                { p: "참고: Instagram은 댓글 → DM 자동화를 지원하지만, TikTok은 DM → DM 자동화만 지원해요." },
                {
                  ul: [
                    "Instagram에서는 “Comment ___ for…” 형식으로 써 주세요",
                    "TikTok에서는 “DM me ___ for…” 형식으로 써 주세요",
                  ],
                },
              ],
            },
            { h3: "일반" },
            { p: "개인 초대 링크 [joincandid.co/adam](https://joincandid.co/adam)은 원하는 곳 어디에든 자유롭게 공유해도 돼요. SNS 프로필, 링크트리, 내 학생들 등." },
          ],
        },
      ],
    },
    {
      title: "기타",
      sections: [
        {
          id: "automations",
          icon: "🤖",
          title: "TikTok & Instagram 자동화 설정하기",
          blocks: [
            { p: "Instagram이나 TikTok에 숏폼 콘텐츠를 올린다면, 댓글과 DM에 자동으로 답하는 자동화를 만들 수 있어요. 그러면 학생들이 영상을 본 뒤 Candid에서 바로 그 영상으로 공부를 시작하기 쉬워져요." },
            { p: "아담이 통화로 두 가지 모두 설정을 도와드릴 수 있어요." },
            { h3: "Instagram" },
            { p: "Instagram 자동화에는 Manychat 사용을 추천해요. 이미 Manychat 계정이 있다면 직접 만든 자동화를 그대로 써도 돼요. 계정이 없다면 아담이 만들어 드릴 수 있어요." },
            { p: "자동화는 하나만 만드는 걸 추천해요. “speak” 같은 트리거 단어 하나에, 항상 같은 링크인 내 프로필 링크([joincandid.co/adam](https://joincandid.co/adam))를 보내도록 하면 돼요. 그러면 영상마다 자동화를 새로 만들 필요 없이, 한 번만 설정해 두면 앞으로 올리는 모든 영상에 적용돼요." },
            { h3: "TikTok" },
            { p: "TikTok 자동화를 준비하려면, 아담과 통화하면서 함께 설정하는 게 가장 쉬워요." },
          ],
        },
        {
          id: "payment",
          icon: "💰",
          title: "정산",
          blocks: [
            { p: "Candid는 매월 1일에 지난달 수익을 지급해요." },
            { p: "송금 수수료 때문에 지급 기준 금액은 $10예요. 누적 수익이 $10에 도달하면 지급돼요." },
            { p: "학생별 수익 내역은 Candid 튜터 대시보드에서 확인할 수 있어요. 첫 지급이 준비되면 아담과 함께 지급 방법을 설정하면 돼요." },
          ],
        },
        {
          id: "attribution",
          icon: "✉️",
          title: "어트리뷰션 (초대 학생 확인)",
          blocks: [
            { p: "어트리뷰션 = 학생이 나의 초대로 왔다는 것을 확인하는 방법이에요." },
            { p: "두 가지 방법을 사용하며, 아래에 모두 정리했어요." },
            { p: "참고: 내가 초대한 학생은 모두 Candid 대시보드의 “Students” 섹션에 표시돼요." },
            { h3: "1. Candid 초대 링크" },
            {
              side: {
                body: [
                  { p: "학생이 내 초대 링크를 누르고 Candid에 들어오면, 자동으로 감지돼요." },
                  { p: "기본 Candid 프로필 링크([joincandid.co/adam](https://joincandid.co/adam))와 개별 Candid 레슨 링크([joincandid.co/adam/wuhb3o](https://joincandid.co/adam/wuhb3o)) 모두에 적용돼요. (개별 Candid 레슨 링크는 YouTube 영상에만 해당돼요)" },
                  { p: "학생이 내 링크로 앱에 들어왔는지 확인하기 위해 오른쪽과 같은 확인 메뉴를 보여줘요." },
                ],
                img: { ...IMG.link_confirm, alt: "“Did Mia invite you to Candid?” 화면과 Yes / No 버튼" },
              },
            },
            { h3: "2. 온보딩 질문" },
            { p: "학생이 어떤 이유로 내 개인 초대 링크를 통해 들어오지 않더라도, 모든 학생에게 가장 먼저 묻는 질문 중 하나가 어떤 튜터가 초대했는지예요." },
            { p: "학생들이 자신을 초대한 튜터를 꼭 알려주도록 최선을 다하고 있어요." },
            { p: "화면은 아래와 같아요:" },
            {
              gallery: [
                { ...IMG.onboarding_question, alt: "어떤 튜터가 초대했는지 묻는 온보딩 화면", caption: "온보딩 초반 화면 중 하나" },
                { ...IMG.onboarding_more, alt: "전체 튜터 목록", caption: "아래쪽 버튼을 누르면" },
                { ...IMG.onboarding_search, alt: "튜터 이름 검색", caption: "튜터 이름을 검색했을 때" },
              ],
            },
          ],
        },
      ],
    },
  ],
  footer: "참고: 문제, 질문, 아이디어 등 무엇이든 있으면 언제든 아담에게 알려주세요. 기꺼이 도와드릴게요.",
};

export const CREATOR_GUIDE: Record<"en" | "ko", GuideDoc> = { en: EN, ko: KO };
