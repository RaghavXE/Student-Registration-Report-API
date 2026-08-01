const express = require("express");
const fs = require("fs");
const os = require("os");
const path = require("path");

const app = express();
app.use(express.json());



const studentsFile = path.join(__dirname, "students.json");
const backupFile = path.join(__dirname, "students_backup.json");
const logsDir = path.join(__dirname, "logs");
const logFile = path.join(logsDir, "server.log");



if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir);
if (!fs.existsSync(studentsFile)) fs.writeFileSync(studentsFile, "[]");

function pad(n) {

  return n < 10 ? "0" + n : n;

}

function timestamp() {


  const d = new Date();
  const date = `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;


  return `${date} ${time}`;
}

app.use((req, res, next) => {

  const line = `${timestamp()} ${req.method} ${req.originalUrl}\n`;


  fs.appendFile(logFile, line, () => {});
  next();
});




function readStudents() {
  return new Promise((resolve, reject) => {

    fs.readFile(studentsFile, "utf8", (err, data) => {

      if (err) return reject(err);
      resolve(JSON.parse(data || "[]"));
    });
  });
}

function writeStudents(students) {
  return new Promise((resolve, reject) => {

    fs.writeFile(studentsFile, JSON.stringify(students, null, 2), (err) => {
      if (err) return reject(err);
      resolve();

    });
  });
}

app.get("/", (req, res) => {
  res.json({ message: "Assessment Running" });
});

app.get("/system", (req, res) => {

  res.json({
    osName: os.type(),
    platform: os.platform(),
    cpuArch: os.arch(),
    totalMemory: os.totalmem(),
    freeMemory: os.freemem(),

    homeDir: os.homedir(),
    currentFileName: path.basename(__filename),
    currentFolderName: path.basename(__dirname),

  });
});

app.post("/student", async (req, res) => {
  const { name, age, course } = req.body;
  if (!name || !age || !course || age <= 15) {

    return res.json({ success: false, message: "Invalid Data" });
  }
  const students = await readStudents();
  const newStudent = { id: students.length ? students[students.length - 1].id + 1 : 1, name, age, course };
  students.push(newStudent);


  await writeStudents(students);
  res.json({ success: true, message: "Student Registered" });


});

app.get("/students", (req, res) => {
  fs.readFile(studentsFile, "utf8", (err, data) => {

    if (err) return res.status(500).json({ message: "Server Error" });


    res.json(JSON.parse(data || "[]"));
  });



});

app.get("/student/:id", async (req, res) => {


  const students = await readStudents();

  const student = students.find((s) => s.id == req.params.id);
  if (!student) return res.json({ message: "Student Not Found" });

  res.json(student);
});

app.get("/search", async (req, res) => {
  const { course } = req.query;
  const students = await readStudents();

  const result = students.filter((s) =>

    s.course.toLowerCase().includes((course || "").toLowerCase())

  );
  res.json(result);

  
});

app.get("/filter", async (req, res) => {
  const minAge = Number(req.query.minAge);
  const students = await readStudents();
  const result = students.filter((s) => s.age >= minAge);
  res.json(result);
});

app.get("/report", async (req, res) => {
  const students = await readStudents();
  const totalStudents = students.length;
  const averageAge = totalStudents
    ? students.reduce((sum, s) => sum + s.age, 0) / totalStudents
    : 0;
  const courses = [...new Set(students.map((s) => s.course))];
  res.json({ totalStudents, averageAge, courses });
});

app.get("/download-path", (req, res) => {
  res.json({
    absolutePath: path.join(studentsFile),
    fileExtension: path.extname(studentsFile),
    fileName: path.basename(studentsFile),
    parentFolder: path.dirname(studentsFile),
  });
});

app.post("/backup", (req, res) => {
  fs.copyFile(studentsFile, backupFile, (err) => {
    if (err) return res.status(500).json({ message: "Backup Failed" });
    res.json({ message: "Backup Created" });
  });
});

app.get("/student/:id/report", async (req, res) => {
  const students = await readStudents();
  const student = students.find((s) => s.id == req.params.id);
  if (!student) return res.json({ message: "Student Not Found" });
  res.json({
    student,
    system: {
      platform: os.platform(),
      cpu: os.arch(),
    },
    serverTime: timestamp(),
  });
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});
