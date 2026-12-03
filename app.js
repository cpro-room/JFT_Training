let allQuestions = [];
let currentQuestions = [];
let currentQuestionIndex = 0;
let userAnswers = [];
let section3AudioPlayCounts = {};

let currentSectionNumber = 1;
let availableSections = [];

let testStartTime = null;
let testEndTime = null;
let testResults = [];

let reviewMode = false;

let testQuestionsBySection = {};
let testQuestionOrderBySection = {};
let testQuestionIdsBySection = {};

let timerInterval = null;
let remainingTime = 60 * 60;

const startScreen = document.getElementById("start-screen");
const quizScreen = document.getElementById("quiz-screen");
const resultScreen = document.getElementById("result-screen");

const finishModal = document.getElementById("finish-modal");
const finishYesButton = document.getElementById("finish-yes-button");
const finishNoButton = document.getElementById("finish-no-button");

const resultSection1 = document.getElementById("result-section1");
const resultSection2 = document.getElementById("result-section2");
const resultSection3 = document.getElementById("result-section3");
const resultSection4 = document.getElementById("result-section4");

const resultTotalCorrect =
    document.getElementById("result-total-correct");

const resultScore =
    document.getElementById("result-score");

const resultLevel =
    document.getElementById("result-level");

const resultTime =
    document.getElementById("result-time");

const resultAnswerTable =
    document.getElementById("result-answer-table");

const resultHomeButton =
    document.getElementById("result-home-button");

const questionNumberElement =
    document.getElementById("question-number");

const sectionNameElement =
    document.getElementById("section-name");

const selectedCourseElement =
    document.getElementById("selected-course");

const questionTextElement =
    document.getElementById("question-text");

const englishQuestionTextElement =
    document.getElementById("english-question-text");

const questionImageArea =
    document.getElementById("question-image-area");

const answerList =
    document.getElementById("answer-list");

const questionButtons =
    document.getElementById("question-buttons");

const nextButton =
    document.getElementById("next-button");

const backButton =
    document.getElementById("back-button");

const finishButton =
    document.getElementById("finish-button");

const sectionNavigationButtons =
    document.querySelectorAll(".section-bar-small");

const courseButtons =
    document.getElementById("course-buttons");

function isImageFileName(value) {
    if (!value) {
        return false;
    }

    const name = String(value).trim().toLowerCase();

    return (
        name.endsWith(".png") ||
        name.endsWith(".jpg") ||
        name.endsWith(".jpeg") ||
        name.endsWith(".webp") ||
        name.endsWith(".gif")
    );
}

function getImagePath(value) {
    const text = String(value || "").trim();

    if (text === "") {
        return "";
    }

    if (
        text.startsWith("image/") ||
        text.startsWith("./image/")
    ) {
        return text;
    }

    return "image/" + text;
}


function getAudioPath(value) {
    let text = String(value || "").trim();

    if (text === "") {
        return "";
    }

    text = text
        .replace(/^image\//i, "")
        .replace(/^audio\//i, "")
        .replace(/^\.\//, "");

    return "audio/" + text;
}

function splitLines(value) {
    return String(value || "")
        .replace(/<br\s*\/?>/gi, "\n")
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(line => line !== "");
}


function renderText(container, text) {
    container.innerHTML = "";

    if (text === null || text === undefined) {
        return;
    }

    let value = String(text);

    const rubyBracketPattern =
        /([\u4E00-\u9FFF]+)\s*【([^】]+)】/g;

    value = value.replace(
        rubyBracketPattern,
        function (match, kanji, reading) {
            return (
                "<ruby>" +
                kanji +
                "<rt>" +
                reading +
                "</rt></ruby>"
            );
        }
    );

    const parts = value.split(
        /(<ruby>[\s\S]*?<\/ruby>|〈[^〉]*〉|<br\s*\/?>|\r?\n)/gi
    );

    parts.forEach(part => {
        if (part === "") {
            return;
        }

        if (/^〈[^〉]*〉$/.test(part)) {
            const underline = document.createElement("span");

            underline.style.textDecoration = "underline";
            underline.textContent = part.slice(1, -1);

            container.appendChild(underline);
            return;
        }

        if (/^<ruby>[\s\S]*<\/ruby>$/i.test(part)) {
            const match = part.match(
                /^<ruby>([\s\S]*?)<rt>([\s\S]*?)<\/rt>(?:<rp>[\s\S]*?<\/rp>)?<\/ruby>$/i
            );

            if (match) {
                const ruby = document.createElement("ruby");

                ruby.appendChild(
                    document.createTextNode(match[1])
                );

                const rt = document.createElement("rt");
                rt.textContent = match[2];

                ruby.appendChild(rt);
                container.appendChild(ruby);
            } else {
                container.appendChild(
                    document.createTextNode(part)
                );
            }

            return;
        }

        if (
            /^<br\s*\/?>$/i.test(part) ||
            /^\r?\n$/.test(part)
        ) {
            container.appendChild(
                document.createElement("br")
            );

            return;
        }

        container.appendChild(
            document.createTextNode(part)
        );
    });
}

function createTextElement(text, className) {
    const span = document.createElement("span");

    if (className) {
        span.className = className;
    }

    renderText(span, text);

    return span;
}

async function loadQuestions() {
    try {
        const response =
            await fetch("questions.json?ts=" + Date.now());

        if (!response.ok) {
            throw new Error(
                "questions.json の読み込みに失敗"
            );
        }

        allQuestions = await response.json();

        console.log(
            "問題データ読み込み完了：",
            allQuestions.length,
            "問"
        );

        createCourseButtons();
    } catch (error) {
        console.error(error);

        alert(
            "問題データを読み込めませんでした。"
        );
    }
}

function createCourseButtons() {
    const container =
        document.getElementById("course-buttons");

    if (!container) {
        return;
    }

    container.innerHTML = "";

    fetch("course_buttons.json?ts=" + Date.now())
        .then(response => response.json())
        .then(buttonLayout => {
            for (let columnIndex = 0; columnIndex < 4; columnIndex++) {
                const column = document.createElement("div");

                column.className = "course-column";

                for (
                    let rowIndex = 0;
                    rowIndex < buttonLayout.length;
                    rowIndex++
                ) {
                    const course =
                        String(
                            buttonLayout[rowIndex][columnIndex] || ""
                        ).trim();

                    if (course === "") {
                        continue;
                    }

                    const button =
                        document.createElement("button");

                    button.type = "button";

    button.className =
    "course-button " +
    (
        course.includes("A1")
            ? "beginner"
            : course.includes("A2-1")
                ? "beginner1"
                : course.includes("A2-2")
                    ? "beginner2"
                    : course.includes("JFT")
                        ? "jft"
                        : ""
    );

                    button.dataset.course = course;
                    button.textContent = course;

                    const hasQuestions =
                        allQuestions.some(
                            question =>
                                String(
                                    question.course || ""
                                ).trim() === course
                        );

                    if (hasQuestions) {
                        button.addEventListener(
                            "click",
                            () => startTest(course)
                        );
                    } else {
                        button.disabled = true;
                    }

                    column.appendChild(button);
                }

                container.appendChild(column);
            }
        })
        .catch(error => {
            console.error(
                "course_buttons.json の読み込みに失敗しました。",
                error
            );
        });
}

function startTimer() {
    if (timerInterval !== null) {
        clearInterval(timerInterval);
    }

    remainingTime = 60 * 60;

    const timerStartTime = Date.now();

    updateTimerDisplay();

    timerInterval = setInterval(() => {
        const elapsedSeconds =
            Math.floor(
                (Date.now() - timerStartTime) / 1000
            );

        remainingTime =
            60 * 60 - elapsedSeconds;

        if (remainingTime <= 0) {
            remainingTime = 0;

            updateTimerDisplay();

            clearInterval(timerInterval);
            timerInterval = null;

            showResultScreen();
            return;
        }

        updateTimerDisplay();
    }, 250);
}

function updateTimerDisplay() {
    const timerElement =
        document.getElementById("timer");

    if (!timerElement) {
        return;
    }

    const minutes =
        Math.floor(remainingTime / 60);

    const seconds =
        remainingTime % 60;

    timerElement.textContent =
        String(minutes).padStart(2, "0") +
        ":" +
        String(seconds).padStart(2, "0");
}

function startTest(course) {
    section3AudioPlayCounts = {};
    reviewMode = false;

    testStartTime = Date.now();
    testEndTime = null;
    testResults = [];

    testQuestionsBySection = {};
    testQuestionOrderBySection = {};
    testQuestionIdsBySection = {};

    const courseQuestions =
        getCourseQuestions(course);

    if (courseQuestions.length === 0) {
        alert(
            "このコースには現在、問題がありません。"
        );
        return;
    }

    startTimer();

    availableSections = [];

    courseQuestions.forEach(question => {
        const sectionNumber =
            getSectionNumber(question.section);

        if (
            !availableSections.includes(sectionNumber)
        ) {
            availableSections.push(sectionNumber);
        }
    });

    availableSections.sort(
        (a, b) => a - b
    );

    availableSections.forEach(sectionNumber => {
        const questions =
            getQuestionsForSection(
                sectionNumber,
                course
            );

        testQuestionsBySection[sectionNumber] =
            [...questions];

        testQuestionOrderBySection[sectionNumber] =
            questions.map(question => question.id);

        testQuestionIdsBySection[sectionNumber] =
            questions.map(question => question.id);
    });

    currentSectionNumber =
        availableSections[0];

    currentQuestions =
        [...testQuestionsBySection[currentSectionNumber]];

    currentQuestionIndex = 0;

    userAnswers =
        new Array(courseQuestions.length).fill(null);

    selectedCourseElement.textContent = course;

    startScreen.classList.add("hidden");
    quizScreen.classList.remove("hidden");

    createQuestionButtons();
    updateSectionNavigation();
    showQuestion(0);

    scrollToTop();
}

function getCourseQuestions(course) {
    return allQuestions.filter(
        question =>
            String(
                question.course || ""
            ).trim() === course
    );
}

function getCurrentCourseQuestions() {
    return getCourseQuestions(
        selectedCourseElement.textContent
    );
}

function getSectionNumber(sectionName) {
    if (!sectionName) {
        return 0;
    }

    const match =
        String(sectionName).match(
            /Section(\d+)/i
        );

    return match ? Number(match[1]) : 0;
}

function getQuestionsForSection(sectionNumber, course) {
    const sectionQuestions =
        getCourseQuestions(course).filter(
            question =>
                getSectionNumber(question.section) ===
                sectionNumber
        );

    shuffleArray(sectionQuestions);

    sectionQuestions.forEach(
        (question, index) => {
            question._testOrder = index;
            prepareRandomChoices(question);
        }
    );

    return sectionQuestions;
}

function shuffleArray(array) {
    for (
        let i = array.length - 1;
        i > 0;
        i--
    ) {
        const j =
            Math.floor(
                Math.random() * (i + 1)
            );

        [array[i], array[j]] =
            [array[j], array[i]];
    }

    return array;
}

function prepareRandomChoices(question) {
    if (
        !Array.isArray(question.choices) ||
        question.choices.length === 0
    ) {
        return;
    }

    const createOrder = () => {
        const order =
            question.choices.map(
                (_, index) => index
            );

        shuffleArray(order);

        return order;
    };

    if (
        question.section === "Section3" ||
        question.section === "Section4"
    ) {
        let subQuestionCount = 1;

        question.choices.forEach(choice => {
            const textLines =
                splitLines(choice.text || "");

            const imageLines =
                splitLines(choice.image || "");

            subQuestionCount =
                Math.max(
                    subQuestionCount,
                    textLines.length,
                    imageLines.length
                );
        });

        question._subChoiceOrders = [];

        for (
            let subIndex = 0;
            subIndex < subQuestionCount;
            subIndex++
        ) {
            question._subChoiceOrders[subIndex] =
                createOrder();
        }

        return;
    }

    question._choiceOrder = createOrder();
}

function createQuestionButtons() {
    questionButtons.innerHTML = "";

    currentQuestions.forEach(
        (question, index) => {
            const button =
                document.createElement("button");

            button.type = "button";
            button.className = "question-number";
            button.textContent = index + 1;

            button.addEventListener(
                "click",
                () => {
                    currentQuestionIndex = index;
                    showQuestion(index);
                }
            );

            questionButtons.appendChild(button);
        }
    );
}

function showQuestion(index) {
    if (
        index < 0 ||
        index >= currentQuestions.length
    ) {
        return;
    }

    document
        .querySelectorAll(".section3-audio-container")
        .forEach(container => {
            if (container._stopSection3Audio) {
                container._stopSection3Audio();
            }
        });

    const question =
        currentQuestions[index];

    const questionId =
        document.getElementById("question-id");

    if (questionId) {
        questionId.textContent = question.id;
    }

    questionNumberElement.textContent =
        "Question: " + (index + 1);

    sectionNameElement.textContent =
        "Section: " + getSectionName(question);

    renderText(
        englishQuestionTextElement,
        question.englishQuestion || ""
    );

    questionTextElement.innerHTML = "";
    questionImageArea.innerHTML = "";
    answerList.innerHTML = "";

    if (question.section === "Section4") {
        showSection4Question(question);
    } else {
        showNormalQuestion(question);

        showAnswers(
            question.choices || [],
            getSavedAnswer(question),
            question.section
        );
    }

    updateQuestionButtons();
    updateNavigationButtons();
    updateSectionNavigation();

    if (reviewMode) {
        const questionArea =
            document.querySelector(".question-area");

        if (questionArea) {
            questionArea.scrollTop = 0;
        }
    }
}

function resetQuestionMediaClasses() {
    questionTextElement.classList.remove(
        "section4-question-text",
        "section3-question-text",
        "question-with-image"
    );

    questionImageArea.classList.remove(
        "section4-image-area",
        "section3-media-area",
        "no-media"
    );

    questionImageArea.style.height = "";
    questionImageArea.style.minHeight = "";
    questionImageArea.style.padding = "";
    questionImageArea.style.display = "";
}

function showNormalQuestion(question) {
    resetQuestionMediaClasses();

    if (question.section === "Section3") {
        questionTextElement.classList.add(
            "section3-question-text"
        );

        showSection3Media(
            question.questionImage || "",
            question.audio || ""
        );

        questionTextElement.innerHTML = "";
        questionTextElement.style.display = "none";

        return;
    }

    if (
        question.questionImage &&
        isImageFileName(
            String(question.questionImage).trim()
        )
    ) {
        questionTextElement.innerHTML = "";
        questionTextElement.style.display = "none";
    } else {
        questionTextElement.style.display = "";

        renderText(
            questionTextElement,
            question.question || ""
        );
    }

    showQuestionMedia(
        question.questionImage,
        question.audio,
        question.section
    );
}

function createAudioElement(fileName) {
    const audio =
        document.createElement("audio");

    audio.controls = true;
    audio.controlsList =
        "nodownload noplaybackrate";
    audio.preload = "metadata";

    audio.src =
        getAudioPath(
            String(fileName)
                .replace(/^audio\//i, "")
        );

    audio.className = "question-audio";

    return audio;
}


function createSection3AudioElement(fileName) {
    const audioKey =
        String(fileName)
            .replace(/^audio\//i, "")
            .trim()
            .toLowerCase();

    const container =
        document.createElement("div");

    container.className =
        "section3-audio-container";

    container.style.display = "flex";
    container.style.alignItems = "center";
    container.style.gap = "8px";
    container.style.width = "320px";
    container.style.maxWidth = "100%";
    container.style.boxSizing = "border-box";
    container.style.padding = "5px 8px";
    container.style.border = "1px solid #aaa";
    container.style.borderRadius = "6px";
    container.style.backgroundColor = "#f5f5f5";

    const audio =
        document.createElement("audio");

    audio.controls = false;
    audio.preload = "metadata";
    audio.src = getAudioPath(audioKey);
    audio.className = "question-audio";

    const button =
        document.createElement("button");

    button.type = "button";
    button.textContent = "▶";
    button.setAttribute("aria-label", "音声を再生");
    button.style.flexShrink = "0";
    button.style.width = "48px";
    button.style.height = "40px";
    button.style.fontSize = "26px";
    button.style.border = "none";
    button.style.borderRadius = "4px";
    button.style.backgroundColor = "transparent";
    button.style.color = "#222";
    button.style.cursor = "pointer";
    button.style.padding = "0";

    let playCount =
        section3AudioPlayCounts[audioKey] || 0;

    const remainingDisplay =
        document.createElement("span");

    remainingDisplay.style.fontSize = "10px";
    remainingDisplay.style.color = "#777";
    remainingDisplay.style.whiteSpace = "nowrap";
    remainingDisplay.textContent =
        "あと" + (2 - playCount) + "かい";

    const progressArea =
        document.createElement("div");

    progressArea.style.flex = "1";
    progressArea.style.minWidth = "25px";
    progressArea.style.display = "flex";
    progressArea.style.flexDirection = "column";
    progressArea.style.gap = "3px";

    const timeDisplay =
        document.createElement("span");

    timeDisplay.style.fontSize = "12px";
    timeDisplay.style.color = "#555";
    timeDisplay.style.whiteSpace = "nowrap";
    timeDisplay.style.fontVariantNumeric = "tabular-nums";
    timeDisplay.textContent = "0:00 / 0:00";

    const progress =
        document.createElement("div");

    progress.style.height = "5px";
    progress.style.backgroundColor = "#ccc";
    progress.style.borderRadius = "5px";
    progress.style.overflow = "hidden";
    progress.style.pointerEvents = "none";

    const progressFill =
        document.createElement("div");

    progressFill.style.width = "0%";
    progressFill.style.height = "100%";
    progressFill.style.backgroundColor = "#555";
    progressFill.style.pointerEvents = "none";

    progress.appendChild(progressFill);

    progressArea.appendChild(remainingDisplay);
    progressArea.appendChild(timeDisplay);
    progressArea.appendChild(progress);

    let playbackStarted = false;
    let playbackFinished = false;

    button.disabled = playCount >= 2;

    function formatTime(seconds) {
        if (!Number.isFinite(seconds)) {
            return "0:00";
        }

        const minutes = Math.floor(seconds / 60);
        const remainingSeconds =
            Math.floor(seconds % 60);

        return minutes + ":" +
            String(remainingSeconds).padStart(2, "0");
    }

    function updateDisplay() {
        timeDisplay.textContent =
            formatTime(audio.currentTime) +
            " / " +
            formatTime(audio.duration);

        if (
            Number.isFinite(audio.duration) &&
            audio.duration > 0
        ) {
            progressFill.style.width =
                (audio.currentTime / audio.duration * 100) +
                "%";
        }
    }

    function finishPlayback() {
        if (!playbackStarted || playbackFinished) {
            return;
        }

        playbackFinished = true;
        playbackStarted = false;

        audio.pause();

        button.textContent = "▶";
        button.setAttribute("aria-label", "音声を再生");
        button.disabled = playCount >= 2;

        updateDisplay();
    }

    audio.addEventListener("loadedmetadata", updateDisplay);
    audio.addEventListener("timeupdate", updateDisplay);

    audio.addEventListener("ended", () => {
        finishPlayback();
        progressFill.style.width = "100%";
    });

    // 一時停止操作が発生しても再生を中断させない
    audio.addEventListener("pause", () => {
        if (
            playbackStarted &&
            !playbackFinished &&
            !audio.ended
        ) {
            audio.play().catch(error => {
                console.error(
                    "音声を再生できませんでした。",
                    error
                );
            });
        }
    });

    button.addEventListener("click", () => {
        if (
            playbackStarted ||
            playCount >= 2
        ) {
            return;
        }

        playbackFinished = false;

        playCount++;
        section3AudioPlayCounts[audioKey] = playCount;

        remainingDisplay.textContent =
            "あと" + (2 - playCount) + "かい";

        playbackStarted = true;
        button.disabled = true;
        button.textContent = "▶";
        audio.currentTime = 0;

        audio.play().catch(error => {
            if (!playbackFinished) {
                playbackStarted = false;
                playbackFinished = true;

                button.disabled = true;

                console.error(
                    "音声を再生できませんでした。",
                    error
                );
            }
        });
    });

    // 問題を離れた時点で再生を終了する
    container._stopSection3Audio = () => {
        finishPlayback();
    };

    container.appendChild(button);
    container.appendChild(progressArea);

    // audio要素は再生機能に使用するが、操作UIは表示しない
    container.appendChild(audio);

    return container;
}

function createImageElement(fileName, className = "question-image") {
    const img =
        document.createElement("img");

    img.src =
        getImagePath(
            String(fileName)
                .replace(/^image\//i, "")
        );

    img.alt = "Question image";
    img.className = className;

    return img;
}

function showSection3Media(questionText, audioPath) {
    questionImageArea.innerHTML = "";

    questionImageArea.classList.remove("no-media");
    questionImageArea.classList.add(
        "section3-media-area"
    );

    const lines = splitLines(questionText);

    let audioFile = "";
    let imageFile = "";

    lines.forEach(line => {
        const value = String(line).trim();

        if (
            value.toLowerCase().endsWith(".mp3")
        ) {
            audioFile = value;
        } else if (
            isImageFileName(value)
        ) {
            imageFile = value;
        }
    });

    if (
        audioFile === "" &&
        audioPath &&
        String(audioPath).trim() !== ""
    ) {
        audioFile =
            String(audioPath).trim();
    }

if (audioFile !== "") {
    questionImageArea.appendChild(
        createSection3AudioElement(audioFile)
    );
}

    if (imageFile !== "") {
        questionImageArea.appendChild(
            createImageElement(imageFile)
        );
    }
}

function showQuestionMedia(
    imagePath,
    audioPath,
    section
) {
    questionImageArea.innerHTML = "";
    questionImageArea.classList.remove("no-media");

    if (section === "Section3") {
        const mediaLines =
            splitLines(imagePath);

        mediaLines.forEach(line => {
            const fileName =
                String(line)
                    .trim()
                    .replace(/^image\//i, "")
                    .replace(/^audio\//i, "");

        if (
    fileName.toLowerCase().endsWith(".mp3")
) {
    questionImageArea.appendChild(
        createSection3AudioElement(fileName)
    );

    return;
}

            if (isImageFileName(fileName)) {
                questionImageArea.appendChild(
                    createImageElement(fileName)
                );
            }
        });

        return;
    }

    if (
        audioPath &&
        String(audioPath).trim() !== ""
    ) {
        questionImageArea.appendChild(
            createAudioElement(audioPath)
        );
    }

    if (
        imagePath &&
        String(imagePath).trim() !== ""
    ) {
        const value =
            String(imagePath).trim();

        if (isImageFileName(value)) {
            questionImageArea.appendChild(
                createImageElement(value)
            );
        }
    }

    if (
        getSectionNumber(section) === 1 ||
        getSectionNumber(section) === 2
    ) {
        questionImageArea.classList.toggle(
            "no-media",
            questionImageArea.children.length === 0
        );
    }
}

function showSection4Question(question) {
    questionTextElement.style.display = "none";

    questionImageArea.classList.add(
        "section4-image-area"
    );

    questionTextElement.classList.add(
        "section4-question-text"
    );

    questionTextElement.classList.remove(
        "question-with-image"
    );

    setVerticalAnswerList(answerList);

    let questionImage =
        String(
            question.questionImage || ""
        ).trim();

    const questionText =
        String(
            question.question || ""
        ).trim();

    const questionLines =
        splitLines(question.question || "");

    const subQuestions = [];

    questionLines.forEach(line => {
        const trimmedLine =
            String(line).trim();

        if (
            questionImage === "" &&
            isImageFileName(trimmedLine)
        ) {
            questionImage = trimmedLine;
            return;
        }

        if (isImageFileName(trimmedLine)) {
            return;
        }

        if (trimmedLine !== "") {
            subQuestions.push(line);
        }
    });

    if (
        questionImage !== "" &&
        isImageFileName(questionImage)
    ) {
        const img =
            createImageElement(
                questionImage,
                "section4-question-image"
            );

        img.addEventListener(
            "error",
            () => {
                console.error(
                    "Section4問題画像を読み込めません：",
                    img.src
                );
            }
        );

        questionImageArea.appendChild(img);
    }

    const choices =
        getValidChoices(question.choices || []);

    const savedAnswers =
        getSavedAnswer(question);

    const hasSubQuestion =
        subQuestions.some(
            line =>
                /[（(]\s*[0-9０-９]+\s*[）)]/.test(line)
        );

    if (!hasSubQuestion) {
        showSection4SingleQuestion(
            questionText,
            choices,
            savedAnswers
        );

        return;
    }

    subQuestions.forEach(
        (subQuestionText, subIndex) => {
            showSection4SubQuestion(
                subQuestionText,
                choices,
                savedAnswers,
                subIndex
            );
        }
    );
}

function showSection4SingleQuestion(
    questionText,
    choices,
    savedAnswers
) {
    const subQuestionElement =
        document.createElement("div");

    subQuestionElement.className =
        "section4-sub-question";

    renderText(
        subQuestionElement,
        questionText
    );

    setFullWidthBlock(
        subQuestionElement
    );

    answerList.appendChild(
        subQuestionElement
    );

    const subAnswerList =
        document.createElement("div");

    subAnswerList.className =
        "section4-sub-answer-list";

    setVerticalAnswerList(subAnswerList);
    setFullWidthBlock(subAnswerList);

    let displayOrder =
        choices.map(
            (_, index) => index
        );

    const currentQuestion =
        currentQuestions[currentQuestionIndex];

    if (
        currentQuestion &&
        Array.isArray(
            currentQuestion._subChoiceOrders
        ) &&
        Array.isArray(
            currentQuestion._subChoiceOrders[0]
        )
    ) {
        displayOrder =
            currentQuestion._subChoiceOrders[0];
    }

    const savedAnswer =
        Array.isArray(savedAnswers)
            ? savedAnswers[0]
            : savedAnswers;

    displayOrder.forEach(originalIndex => {
        const choice = choices[originalIndex];

        if (!choice) {
            return;
        }

        const button =
            createAnswerButton(
                choice,
                originalIndex,
                savedAnswer,
                "Section4"
            );

        subAnswerList.appendChild(button);
    });

    if (subAnswerList.children.length > 0) {
        answerList.appendChild(subAnswerList);
    }
}

function showSection4SubQuestion(
    subQuestionText,
    choices,
    savedAnswers,
    subIndex
) {
    const subQuestionElement =
        document.createElement("div");

    subQuestionElement.className =
        "section4-sub-question";

    renderText(
        subQuestionElement,
        subQuestionText
    );

    setFullWidthBlock(subQuestionElement);

    answerList.appendChild(
        subQuestionElement
    );

    const subAnswerList =
        document.createElement("div");

    subAnswerList.className =
        "section4-sub-answer-list";

    setFullWidthBlock(subAnswerList);

    const subQuestionImageChoices =
        areSubChoicesImages(
            choices,
            subIndex
        );

    subAnswerList.style.setProperty(
        "display",
        "flex",
        "important"
    );

    subAnswerList.style.setProperty(
        "flex-direction",
        subQuestionImageChoices
            ? "row"
            : "column",
        "important"
    );

    subAnswerList.style.setProperty(
        "flex-wrap",
        "nowrap",
        "important"
    );

    const subChoices =
        choices
            .map((choice, originalIndex) => ({
                choice:
                    getSubChoice(
                        choice,
                        subIndex
                    ),
                index: originalIndex
            }))
            .filter(
                item =>
                    item.choice.text !== "" ||
                    item.choice.image !== ""
            );

    let displayOrder =
        subChoices.map(
            item => item.index
        );

    const currentQuestion =
        currentQuestions[currentQuestionIndex];

    if (
        currentQuestion &&
        Array.isArray(
            currentQuestion._subChoiceOrders
        ) &&
        Array.isArray(
            currentQuestion._subChoiceOrders[subIndex]
        )
    ) {
        displayOrder =
            currentQuestion._subChoiceOrders[subIndex];
    }

    const savedSubAnswer =
        Array.isArray(savedAnswers)
            ? savedAnswers[subIndex]
            : null;

    displayOrder.forEach(originalIndex => {
        const item =
            subChoices.find(
                subItem =>
                    subItem.index === originalIndex
            );

        if (!item) {
            return;
        }

        const button =
            createAnswerButton(
                item.choice,
                item.index,
                savedSubAnswer,
                "Section4",
                subIndex
            );

        subAnswerList.appendChild(button);
    });

    if (subAnswerList.children.length > 0) {
        answerList.appendChild(subAnswerList);
    }
}

function getSubChoice(choice, subIndex) {
    const textLines =
        splitLines(choice.text || "");

    const imageLines =
        splitLines(choice.image || "");

    let text =
        (textLines[subIndex] || "").trim();

    let image =
        (imageLines[subIndex] || "").trim();

    if (
        image !== "" &&
        !isImageFileName(image)
    ) {
        text =
            image.replace(
                /^image\//i,
                ""
            );

        image = "";
    }

    return {
        text,
        image
    };
}

function getSectionName(question) {
    switch (question.section) {
        case "Section1":
            return "Script and Vocabulary";

        case "Section2":
            return "Conversation and Expression";

        case "Section3":
            return "Listening";

        case "Section4":
            return "Reading";

        default:
            return question.section || "-";
    }
}

function getValidChoices(choices) {
    return choices.filter(choice => {
        const text =
            String(choice.text || "").trim();

        const image =
            String(choice.image || "").trim();

        return text !== "" || image !== "";
    });
}

function setVerticalAnswerList(element) {
    element.style.setProperty(
        "display",
        "flex",
        "important"
    );

    element.style.setProperty(
        "flex-direction",
        "column",
        "important"
    );

    element.style.setProperty(
        "flex-wrap",
        "nowrap",
        "important"
    );
}

function setFullWidthBlock(element) {
    element.style.setProperty(
        "width",
        "100%",
        "important"
    );
}

function showAnswers(
    choices,
    savedAnswer,
    section
) {
    answerList.innerHTML = "";
    answerList.className = "answer-list";

    const validChoices =
        getValidChoices(choices);

    if (section === "Section3") {
        const hasSubQuestions =
            validChoices.some(choice => {
                const text =
                    String(choice.text || "");

                const image =
                    String(choice.image || "");

                return (
                    text.includes("\n") ||
                    text.includes("<br") ||
                    image.includes("\n") ||
                    image.includes("<br")
                );
            });

        if (hasSubQuestions) {
            showSection3SubQuestions(
                validChoices,
                savedAnswer
            );

            return;
        }
    }

    const imageChoices =
        validChoices.length > 0 &&
        validChoices.every(
            choice => isChoiceImage(choice)
        );

    if (
        section === "Section3" &&
        imageChoices
    ) {
        answerList.classList.add(
            "image-answer-list"
        );

        setHorizontalAnswerList(answerList);

    } else if (
        section === "Section3" ||
        section === "Section4"
    ) {
        setVerticalAnswerList(answerList);

    } else if (imageChoices) {
        answerList.classList.add(
            "image-answer-list"
        );
    }

    let displayOrder =
        choices.map(
            (_, index) => index
        );

    const currentQuestion =
        currentQuestions[currentQuestionIndex];

    if (
        currentQuestion &&
        Array.isArray(
            currentQuestion._choiceOrder
        )
    ) {
        displayOrder =
            currentQuestion._choiceOrder;
    }

    displayOrder.forEach(originalIndex => {
        const choice =
            choices[originalIndex];

        if (!choice) {
            return;
        }

        const text =
            String(choice.text || "").trim();

        const image =
            String(choice.image || "").trim();

        if (
            text === "" &&
            image === ""
        ) {
            return;
        }

        answerList.appendChild(
            createAnswerButton(
                choice,
                originalIndex,
                savedAnswer,
                section
            )
        );
    });
}

function setHorizontalAnswerList(element) {
    element.style.setProperty(
        "display",
        "flex",
        "important"
    );

    element.style.setProperty(
        "flex-direction",
        "row",
        "important"
    );

    element.style.setProperty(
        "flex-wrap",
        "nowrap",
        "important"
    );
}

function isChoiceImage(choice) {
    const image =
        String(choice.image || "").trim();

    const text =
        String(choice.text || "").trim();

    if (image !== "") {
        return isImageFileName(image);
    }

    return isImageFileName(text);
}

function showSection3SubQuestions(
    choices,
    savedAnswer
) {
    answerList.classList.add(
        "sub-question-container"
    );

    setVerticalAnswerList(answerList);

    let count = 1;

    choices.forEach(choice => {
        const textLines =
            splitLines(choice.text || "");

        const imageLines =
            splitLines(choice.image || "");

        count =
            Math.max(
                count,
                textLines.length,
                imageLines.length
            );
    });

    for (
        let subIndex = 0;
        subIndex < count;
        subIndex++
    ) {
        const title =
            document.createElement("div");

        title.className =
            "sub-question-title";

        title.textContent =
            "（" + (subIndex + 1) + "）";

        answerList.appendChild(title);

        const subAnswerList =
            document.createElement("div");

        subAnswerList.className =
            "sub-answer-list";

        const subQuestionImageChoices =
            areSubChoicesImages(
                choices,
                subIndex
            );

        subAnswerList.style.setProperty(
            "display",
            "flex",
            "important"
        );

        subAnswerList.style.setProperty(
            "flex-direction",
            subQuestionImageChoices
                ? "row"
                : "column",
            "important"
        );

        subAnswerList.style.setProperty(
            "flex-wrap",
            "nowrap",
            "important"
        );

        if (!subQuestionImageChoices) {
            setFullWidthBlock(subAnswerList);
        }

        const savedSubAnswer =
            Array.isArray(savedAnswer)
                ? savedAnswer[subIndex]
                : null;

        let displayOrder =
            choices.map(
                (_, index) => index
            );

        const currentQuestion =
            currentQuestions[currentQuestionIndex];

        if (
            currentQuestion &&
            Array.isArray(
                currentQuestion._subChoiceOrders
            ) &&
            Array.isArray(
                currentQuestion._subChoiceOrders[subIndex]
            )
        ) {
            displayOrder =
                currentQuestion._subChoiceOrders[subIndex];
        }

        displayOrder.forEach(originalIndex => {
            const choice =
                choices[originalIndex];

            if (!choice) {
                return;
            }

            const textLines =
                splitLines(choice.text || "");

            const imageLines =
                splitLines(choice.image || "");

            const text =
                (textLines[subIndex] || "").trim();

            const image =
                (imageLines[subIndex] || "").trim();

            if (
                text === "" &&
                image === ""
            ) {
                return;
            }

            const subChoice = {
                text,
                image
            };

            const button =
                createAnswerButton(
                    subChoice,
                    originalIndex,
                    savedSubAnswer,
                    "Section3",
                    subIndex
                );

            subAnswerList.appendChild(button);
        });

        if (!subQuestionImageChoices) {
            subAnswerList
                .querySelectorAll(".answer-button")
                .forEach(button => {
                    button.style.setProperty(
                        "width",
                        "100%",
                        "important"
                    );

                    button.style.setProperty(
                        "flex",
                        "none",
                        "important"
                    );
                });
        }

        if (
            subAnswerList.children.length > 0 &&
            Array.from(
                subAnswerList.children
            ).every(
                button =>
                    button.classList.contains(
                        "answer-with-image"
                    )
            )
        ) {
            subAnswerList.classList.add(
                "image-answer-list"
            );
        }

        if (subAnswerList.children.length > 0) {
            answerList.appendChild(
                subAnswerList
            );
        }
    }
}

function areSubChoicesImages(
    choices,
    subIndex
) {
    return (
        choices.length > 0 &&
        choices.every(choice => {
            const subChoice =
                getSubChoice(
                    choice,
                    subIndex
                );

            return (
                (
                    subChoice.image !== "" &&
                    isImageFileName(
                        subChoice.image
                    )
                ) ||
                (
                    subChoice.image === "" &&
                    isImageFileName(
                        subChoice.text
                    )
                )
            );
        })
    );
}

function createAnswerButton(
    choice,
    index,
    savedAnswer,
    section,
    subIndex = null
) {
    const button =
        document.createElement("button");

    button.type = "button";
    button.className = "answer-button";

    const text =
        String(choice.text || "").trim();

    const image =
        String(choice.image || "").trim();

    if (
        image !== "" &&
        isImageFileName(image)
    ) {
        const img =
            createImageElement(
                image,
                "answer-image"
            );

        button.classList.add(
            "answer-with-image"
        );

        button.appendChild(img);

    } else if (isImageFileName(text)) {
        const img =
            createImageElement(
                text,
                "answer-image"
            );

        button.classList.add(
            "answer-with-image"
        );

        button.appendChild(img);

    } else {
        button.appendChild(
            createTextElement(
                text,
                "answer-text"
            )
        );

        button.style.setProperty(
            "text-align",
            "left",
            "important"
        );

        button.querySelector(".answer-text").style.setProperty(
            "text-align",
            "left",
            "important"
        );

        if (section === "Section4") {
            setSection4AnswerStyle(button);
        }
    }

    if (savedAnswer === index) {
        button.classList.add("selected");
    }

    button.addEventListener(
        "click",
        () => {
            if (reviewMode) {
                return;
            }

            const question =
                currentQuestions[currentQuestionIndex];

            saveAnswer(
                question,
                index,
                subIndex
            );

            const parent =
                button.parentElement;

            if (parent) {
                parent
                    .querySelectorAll(
                        ".answer-button"
                    )
                    .forEach(
                        answerButton => {
                            answerButton.classList.remove(
                                "selected"
                            );
                        }
                    );
            }

            button.classList.add("selected");

            updateQuestionButtons();
        }
    );

    return button;
}

function setSection4AnswerStyle(button) {
    button.style.setProperty(
        "width",
        "100%",
        "important"
    );

    button.style.setProperty(
        "min-height",
        "56px",
        "important"
    );

    button.style.setProperty(
        "height",
        "auto",
        "important"
    );

    button.style.setProperty(
        "padding",
        "12px 20px",
        "important"
    );

    button.style.setProperty(
        "white-space",
        "normal",
        "important"
    );

    button.style.setProperty(
        "box-sizing",
        "border-box",
        "important"
    );

    button.style.setProperty(
        "text-align",
        "left",
        "important"
    );
    const answerText =
        button.querySelector(".answer-text");

    if (answerText) {
        answerText.style.setProperty(
            "flex",
            "1",
            "important"
        );
    }
}

function saveAnswer(
    question,
    choiceIndex,
    subIndex = null
) {
    const courseQuestions =
        getCurrentCourseQuestions();

    const globalIndex =
        courseQuestions.findIndex(
            q => q.id === question.id
        );

    if (globalIndex === -1) {
        return;
    }

    if (subIndex !== null) {
        if (
            !Array.isArray(
                userAnswers[globalIndex]
            )
        ) {
            userAnswers[globalIndex] = [];
        }

        userAnswers[globalIndex][subIndex] =
            choiceIndex;

        return;
    }

    userAnswers[globalIndex] =
        choiceIndex;
}

function getSavedAnswer(question) {
    const courseQuestions =
        getCurrentCourseQuestions();

    const globalIndex =
        courseQuestions.findIndex(
            q => q.id === question.id
        );

    if (globalIndex === -1) {
        return null;
    }

    return userAnswers[globalIndex];
}

function updateQuestionButtons() {
    const buttons =
        document.querySelectorAll(
            "#question-buttons .question-number"
        );

    buttons.forEach(
        (button, index) => {
            button.classList.toggle(
                "active",
                index === currentQuestionIndex
            );

            const question =
                currentQuestions[index];

            const answer =
                question
                    ? getSavedAnswer(question)
                    : null;

            const answered =
                Array.isArray(answer)
                    ? answer.some(
                        value =>
                            value !== null &&
                            value !== undefined
                    )
                    : answer !== null &&
                      answer !== undefined;

            button.classList.toggle(
                "answered",
                answered
            );
        }
    );
}

function updateNavigationButtons() {
    backButton.disabled =
        currentQuestionIndex === 0;

    nextButton.disabled =
        currentSectionNumber === 4 &&
        currentQuestionIndex === currentQuestions.length - 1;
}

function getNextSectionNumber() {
    const currentPosition =
        availableSections.indexOf(
            currentSectionNumber
        );

    if (currentPosition === -1) {
        return null;
    }

    if (
        currentPosition <
        availableSections.length - 1
    ) {
        return availableSections[
            currentPosition + 1
        ];
    }

    return null;
}

function moveToNextSection() {
    const nextSection =
        getNextSectionNumber();

    if (nextSection === null) {
        return false;
    }

    const nextQuestions =
        testQuestionsBySection[nextSection];

    if (
        !Array.isArray(nextQuestions) ||
        nextQuestions.length === 0
    ) {
        return false;
    }

    currentSectionNumber =
        nextSection;

    currentQuestions =
        nextQuestions;

    testQuestionsBySection[nextSection] =
        [...currentQuestions];

    testQuestionOrderBySection[nextSection] =
        currentQuestions.map(
            question => question.id
        );

    testQuestionIdsBySection[nextSection] =
        currentQuestions.map(
            question => question.id
        );

    currentQuestionIndex = 0;

    createQuestionButtons();
    updateSectionNavigation();
    showQuestion(0);

    return true;
}

function updateSectionNavigation() {
    sectionNavigationButtons.forEach(
        button => {
            const sectionNumber =
                Number(button.dataset.section);

            button.classList.toggle(
                "active",
                sectionNumber ===
                currentSectionNumber
            );
        }
    );
}

function scrollToTop() {
    window.scrollTo(0, 0);

    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
}

finishButton.addEventListener(
    "click",
    () => {
        finishModal.classList.remove("hidden");
    }
);

finishYesButton.addEventListener(
    "click",
    () => {
        finishModal.classList.add("hidden");

        const moved =
            moveToNextSection();

        if (!moved) {
            showResultScreen();
        }
    }
);

finishNoButton.addEventListener(
    "click",
    () => {
        finishModal.classList.add("hidden");
    }
);

nextButton.addEventListener(
    "click",
    () => {
        if (
            currentQuestionIndex <
            currentQuestions.length - 1
        ) {
            currentQuestionIndex++;

            showQuestion(
                currentQuestionIndex
            );

            scrollToTop();

            return;
        }

        finishModal.classList.remove("hidden");
    }
);

backButton.addEventListener(
    "click",
    () => {
        if (currentQuestionIndex > 0) {
            currentQuestionIndex--;

            showQuestion(
                currentQuestionIndex
            );

            scrollToTop();
        }
    }
);

sectionNavigationButtons.forEach(
    button => {
        button.addEventListener(
            "click",
            function () {
                if (!reviewMode) {
                    return;
                }

                const sectionNumber =
                    Number(this.dataset.section);

                const questions =
                    testQuestionsBySection[
                        sectionNumber
                    ];

                if (
                    !Array.isArray(questions) ||
                    questions.length === 0
                ) {
                    return;
                }

                currentSectionNumber =
                    sectionNumber;

                currentQuestions =
                    testQuestionIdsBySection[
                        sectionNumber
                    ]
                        .map(
                            id =>
                                allQuestions.find(
                                    question =>
                                        question.id === id
                                )
                        )
                        .filter(Boolean);

                currentQuestionIndex = 0;

                createQuestionButtons();
                updateSectionNavigation();
                showQuestion(0);

                scrollToTop();
            }
        );
    }
);

function getSubQuestionCount(question) {
    if (
        question.section === "Section1" ||
        question.section === "Section2"
    ) {
        return 1;
    }

    if (question.section === "Section3") {
        let count = 1;

        (question.choices || []).forEach(choice => {
            const textLines =
                splitLines(choice.text || "");

            const imageLines =
                splitLines(choice.image || "");

            count = Math.max(
                count,
                textLines.length,
                imageLines.length
            );
        });

        return count;
    }

    if (question.section !== "Section4") {
        return 1;
    }

    const questionLines =
        splitLines(question.question || "");

    const subQuestionLines =
        questionLines.filter(
            line =>
                /[（(]\s*[0-9０-９]+\s*[）)]/.test(line)
        );

    return subQuestionLines.length > 0
        ? subQuestionLines.length
        : 1;
}

function hasSubQuestions(question) {
    if (
        question.section !== "Section3" &&
        question.section !== "Section4"
    ) {
        return false;
    }

    const questionLines =
        splitLines(question.question || "");

    return questionLines.some(
        line =>
            /[（(]\s*[0-9０-９]+\s*[）)]/.test(line)
    );
}

function getCorrectAnswerIndex(
    question,
    subIndex = null
) {
    if (!Array.isArray(question.choices)) {
        return -1;
    }

    if (subIndex === null) {
        for (
            let i = 0;
            i < question.choices.length;
            i++
        ) {
            const choice =
                question.choices[i];

            if (
                choice &&
                choice.correct === true
            ) {
                return i;
            }
        }

        return -1;
    }

    for (
        let i = 0;
        i < question.choices.length;
        i++
    ) {
        const choice =
            question.choices[i];

        if (
            !choice ||
            choice.correct !== true
        ) {
            continue;
        }

        const textLines =
            splitLines(choice.text || "");

        const imageLines =
            splitLines(choice.image || "");

        const text =
            (textLines[subIndex] || "").trim();

        const image =
            (imageLines[subIndex] || "").trim();

        if (
            text !== "" ||
            image !== ""
        ) {
            return i;
        }
    }

    return -1;
}

function getUserAnswerForResult(
    question,
    subIndex = null
) {
    const answer =
        getSavedAnswer(question);

    if (subIndex === null) {
        return answer;
    }

    if (!Array.isArray(answer)) {
        return null;
    }

    return answer[subIndex];
}

function calculateResults() {
    const sectionResults = {
        1: { correct: 0, total: 0 },
        2: { correct: 0, total: 0 },
        3: { correct: 0, total: 0 },
        4: { correct: 0, total: 0 }
    };

    const results = [];

    for (
        let sectionNumber = 1;
        sectionNumber <= 4;
        sectionNumber++
    ) {
        const questions =
            testQuestionsBySection[
                sectionNumber
            ] || [];

        questions.forEach(question => {
            const subQuestionCount =
                getSubQuestionCount(question);

            if (subQuestionCount === 1) {
                const userAnswer =
                    getUserAnswerForResult(
                        question
                    );

                const correctAnswer =
                    getCorrectAnswerIndex(
                        question
                    );

                const isCorrect =
                    userAnswer !== null &&
                    userAnswer !== undefined &&
                    correctAnswer !== -1 &&
                    userAnswer === correctAnswer;

                sectionResults[
                    sectionNumber
                ].total++;

                if (isCorrect) {
                    sectionResults[
                        sectionNumber
                    ].correct++;
                }

                results.push({
                    section: sectionNumber,
                    id: question.id,
                    subIndex: null,
                    userAnswer,
                    correctAnswer,
                    isCorrect
                });

                return;
            }

            for (
                let subIndex = 0;
                subIndex < subQuestionCount;
                subIndex++
            ) {
                const userAnswer =
                    getUserAnswerForResult(
                        question,
                        subIndex
                    );

                const correctAnswer =
                    getCorrectAnswerIndex(
                        question,
                        subIndex
                    );

                const isCorrect =
                    userAnswer !== null &&
                    userAnswer !== undefined &&
                    correctAnswer !== -1 &&
                    userAnswer === correctAnswer;

                sectionResults[
                    sectionNumber
                ].total++;

                if (isCorrect) {
                    sectionResults[
                        sectionNumber
                    ].correct++;
                }

                results.push({
                    section: sectionNumber,
                    id: question.id,
                    subIndex,
                    userAnswer,
                    correctAnswer,
                    isCorrect
                });
            }
        });
    }

    return {
        sectionResults,
        results
    };
}

function calculateScore(correct, total) {
    if (total === 0) {
        return 0;
    }

    return Math.round(
        correct / total * 250
    );
}

function formatElapsedTime(milliseconds) {
    const totalSeconds =
        Math.floor(milliseconds / 1000);

    const minutes =
        Math.floor(totalSeconds / 60);

    const seconds =
        totalSeconds % 60;

    return (
        String(minutes).padStart(2, "0") +
        ":" +
        String(seconds).padStart(2, "0")
    );
}

function getResultLevel(score) {
    if (score <= 144) {
        return "もっとがんばりましょう・・・😰";
    }

    if (score <= 174) {
        return "すごいね！👍";
    }

    if (score <= 199) {
        return "よくがんばりました！🌝";
    }

    return "すばらしい！！🥰🎉";
}

function renderResultAnswerTable(results) {
    resultAnswerTable.innerHTML = "";

    const sectionNames = {
        1: "Section1",
        2: "Section2",
        3: "Section3",
        4: "Section4"
    };

    for (
        let sectionNumber = 1;
        sectionNumber <= 4;
        sectionNumber++
    ) {
        const sectionResults =
            results.filter(
                result =>
                    result.section ===
                    sectionNumber
            );

        const sectionBlock =
            document.createElement("div");

        sectionBlock.className =
            "result-section-answer";

        const title =
            document.createElement("div");

        title.className =
            "result-section-answer-title";

        title.textContent =
            sectionNames[sectionNumber];

        sectionBlock.appendChild(title);

        const answerRow =
            document.createElement("div");

        answerRow.className =
            "result-section-answer-row";

        sectionResults.forEach(
            (result, index) => {
                const item =
                    document.createElement("span");

                item.className =
                    result.isCorrect
                        ? "result-correct"
                        : "result-wrong";

                item.textContent =
                    (index + 1) +
                    (
                        result.isCorrect
                            ? "○"
                            : "×"
                    );

                answerRow.appendChild(item);
            }
        );

        sectionBlock.appendChild(answerRow);

        if (sectionNumber < 4) {
            sectionBlock.style.setProperty(
                "margin-bottom",
                "1em",
                "important"
            );
        }

        resultAnswerTable.appendChild(
            sectionBlock
        );
    }
}

function showResultScreen() {
    section3AudioPlayCounts = {};

    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
    }

    testEndTime = Date.now();

    const {
        sectionResults,
        results
    } = calculateResults();

    resultSection1.textContent =
        sectionResults[1].correct +
        " / " +
        sectionResults[1].total;

    resultSection2.textContent =
        sectionResults[2].correct +
        " / " +
        sectionResults[2].total;

    resultSection3.textContent =
        sectionResults[3].correct +
        " / " +
        sectionResults[3].total;

    resultSection4.textContent =
        sectionResults[4].correct +
        " / " +
        sectionResults[4].total;

    const totalCorrect =
        sectionResults[1].correct +
        sectionResults[2].correct +
        sectionResults[3].correct +
        sectionResults[4].correct;

    const totalQuestions =
        sectionResults[1].total +
        sectionResults[2].total +
        sectionResults[3].total +
        sectionResults[4].total;

    resultTotalCorrect.textContent =
        totalCorrect +
        " / " +
        totalQuestions;

    const resultTotalElement =
        document.querySelector(".result-total");

    if (resultTotalElement) {
        resultTotalElement.style.setProperty(
            "margin-bottom",
            "1em",
            "important"
        );
    }

    if (resultLevel) {
        resultLevel.style.setProperty(
            "margin-top",
            "1em",
            "important"
        );

        resultLevel.style.setProperty(
            "font-size",
            "28px",
            "important"
        );
    }

    if (resultTime) {
        resultTime.style.setProperty(
            "margin-bottom",
            "1em",
            "important"
        );
    }

    const resultSectionScores =
        document.querySelector(
            ".result-section-scores"
        );

    if (resultSectionScores) {
        resultSectionScores.style.setProperty(
            "width",
            "320px",
            "important"
        );

        resultSectionScores.style.setProperty(
            "margin-left",
            "calc(50% - 100px)",
            "important"
        );

        resultSectionScores.style.setProperty(
            "margin-right",
            "auto",
            "important"
        );
    }

    [
        resultSection1,
        resultSection2,
        resultSection3,
        resultSection4,
        resultTotalCorrect
    ].forEach(element => {
        element.style.setProperty(
            "color",
            "#000000",
            "important"
        );

        element.style.setProperty(
            "text-align",
            "left",
            "important"
        );
    });

    const resultTotal =
        document.querySelector(".result-total");

    if (resultTotal) {
        resultTotal.style.setProperty(
            "width",
            "360px",
            "important"
        );

        resultTotal.style.setProperty(
            "margin-left",
            "calc(50% - 100px)",
            "important"
        );

        resultTotal.style.setProperty(
            "margin-right",
            "auto",
            "important"
        );

        resultTotal.style.setProperty(
            "text-align",
            "left",
            "important"
        );

        resultTotal.style.setProperty(
            "border-top",
            "none",
            "important"
        );

        resultTotal.style.setProperty(
            "border-bottom",
            "1px solid #999",
            "important"
        );

        resultTotal.style.setProperty(
            "margin-bottom",
            "1em",
            "important"
        );
    }

    const score =
        calculateScore(
            totalCorrect,
            totalQuestions
        );

    resultScore.textContent =
        "SCORE " + score;

    resultScore.style.setProperty(
        "color",
        "#000000",
        "important"
    );

    resultScore.style.setProperty(
        "text-align",
        "center",
        "important"
    );

    resultScore.style.setProperty(
        "width",
        "100%",
        "important"
    );

    resultLevel.innerHTML =
        getResultLevel(score);

    resultLevel.style.setProperty(
        "margin-bottom",
        "1em",
        "important"
    );

    const elapsedTime =
        testEndTime - testStartTime;

    resultTime.textContent =
        formatElapsedTime(elapsedTime);

    resultAnswerTable.style.setProperty(
        "margin-top",
        "1em",
        "important"
    );

    renderResultAnswerTable(results);

    quizScreen.classList.add("hidden");
    resultScreen.classList.remove("hidden");

    const resultContent =
        document.querySelector(
            ".result-content"
        );

    resultScreen.style.setProperty(
        "padding-top",
        "0px",
        "important"
    );

    resultScreen.style.setProperty(
        "padding-bottom",
        "0px",
        "important"
    );

    resultScreen.style.setProperty(
        "margin-top",
        "0px",
        "important"
    );

    resultScreen.style.setProperty(
        "min-height",
        "0px",
        "important"
    );

    resultScreen.style.setProperty(
        "height",
        "100vh",
        "important"
    );

    resultScreen.style.setProperty(
        "box-sizing",
        "border-box",
        "important"
    );

    resultScreen.style.setProperty(
        "justify-content",
        "flex-start",
        "important"
    );

    resultScreen.style.setProperty(
        "align-items",
        "center",
        "important"
    );

    if (resultContent) {
        resultContent.style.setProperty(
            "margin-top",
            "0px",
            "important"
        );

        resultContent.style.setProperty(
            "padding-top",
            "0px",
            "important"
        );

        resultContent.style.setProperty(
            "transform",
            "none",
            "important"
        );
    }

    resultScreen.scrollTop = 0;
}

resultHomeButton.addEventListener(
    "click",
    () => {
        resultScreen.classList.add("hidden");
        startScreen.classList.remove("hidden");
    }
);

document.addEventListener(
    "click",
    event => {
        if (
            event.target.id !==
            "result-review-button"
        ) {
            return;
        }

        reviewMode = true;

        resultScreen.classList.add("hidden");
        quizScreen.classList.remove("hidden");

        currentSectionNumber = 1;

        currentQuestions =
            [...testQuestionsBySection[1]];

        currentQuestionIndex = 0;

        createQuestionButtons();
        updateSectionNavigation();
        showQuestion(0);

        scrollToTop();
    }
);

const languageButton1 =
    document.getElementById(
        "language-button-1"
    );

const language1Modal =
    document.getElementById(
        "language1-modal"
    );

const language1CloseButton =
    document.getElementById(
        "language1-close-button"
    );

const language1English =
    document.getElementById(
        "language1-english"
    );

const language1Khmer =
    document.getElementById(
        "language1-khmer"
    );

function showLanguage1Modal() {
    const question =
        currentQuestions[currentQuestionIndex];

    if (!question) {
        return;
    }

    renderText(
        language1English,
        question.englishQuestion || ""
    );

    renderText(
        language1Khmer,
        question.khmerQuestion || ""
    );

    language1Modal.classList.remove(
        "hidden"
    );
}

languageButton1.addEventListener(
    "click",
    showLanguage1Modal
);

language1CloseButton.addEventListener(
    "click",
    () => {
        language1Modal.classList.add(
            "hidden"
        );
    }
);

const language1ModalContent =
    document.querySelector(
        ".language1-modal-content"
    );

let language1Dragging = false;
let language1DragOffsetX = 0;
let language1DragOffsetY = 0;


language1ModalContent.addEventListener(
    "mousedown",
    event => {
        if (
            event.target ===
            language1CloseButton
        ) {
            return;
        }

        const rect =
            language1ModalContent.getBoundingClientRect();

        language1DragOffsetX =
            event.clientX - rect.left;

        language1DragOffsetY =
            event.clientY - rect.top;

        language1Dragging = true;

        language1ModalContent.style.left =
            rect.left + "px";

        language1ModalContent.style.top =
            rect.top + "px";

        language1ModalContent.style.margin =
            "0";

        language1ModalContent.style.transform =
            "none";

        event.preventDefault();
    }
);

document.addEventListener(
    "mousemove",
    event => {
        if (!language1Dragging) {
            return;
        }

        language1ModalContent.style.left =
            (
                event.clientX -
                language1DragOffsetX
            ) + "px";

        language1ModalContent.style.top =
            (
                event.clientY -
                language1DragOffsetY
            ) + "px";
    }
);

document.addEventListener(
    "mouseup",
    () => {
        language1Dragging = false;
    }
);

loadQuestions();