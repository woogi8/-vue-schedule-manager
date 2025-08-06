const express = require('express');
const cors = require('cors');
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

// 한글 인코딩 설정
process.env.NODE_OPTIONS = '--max-old-space-size=4096';

const app = express();
const PORT = 3001;
const EXCEL_FILE = 'schedule.xlsx';

app.use(cors());
app.use(express.json());

function initializeExcelFile() {
  if (!fs.existsSync(EXCEL_FILE)) {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet([]);
    XLSX.utils.book_append_sheet(wb, ws, 'Schedule');
    XLSX.writeFile(wb, EXCEL_FILE);
    console.log('schedule.xlsx 파일이 생성되었습니다.');
  }
}

function readExcelFile() {
  try {
    if (!fs.existsSync(EXCEL_FILE)) {
      return [];
    }
    const workbook = XLSX.readFile(EXCEL_FILE);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);
    return data;
  } catch (error) {
    console.error('엑셀 파일 읽기 오류:', error);
    return [];
  }
}

function writeExcelFile(data) {
  try {
    console.log('엑셀 파일에 저장할 데이터:', data);
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Schedule');
    
    // 한글 인코딩을 위한 설정
    const writeOpts = {
      bookType: 'xlsx',
      type: 'buffer',
      compression: true,
      Props: {
        Title: "일정관리",
        Subject: "Schedule Management",
        CreatedDate: new Date()
      }
    };
    
    XLSX.writeFile(workbook, EXCEL_FILE, writeOpts);
    console.log('엑셀 파일 저장 완료:', EXCEL_FILE);
    return true;
  } catch (error) {
    console.error('엑셀 파일 쓰기 오류:', error);
    return false;
  }
}

app.get('/api/tasks', (req, res) => {
  console.log('GET /api/tasks 요청 받음');
  const tasks = readExcelFile();
  console.log('읽은 작업 수:', tasks.length);
  
  // 엑셀 데이터를 클라이언트 형태로 변환
  const clientTasks = tasks.map(task => ({
    id: task.id,
    date: task.날짜 || task.date,
    todo: task.할일 || task.todo,
    completedDate: task.완료일 || task.completedDate,
    status: task.상태 || task.status
  }));
  
  res.json(clientTasks);
});

app.post('/api/tasks', (req, res) => {
  console.log('POST /api/tasks 요청 받음:', req.body);
  const newTask = req.body;
  const tasks = readExcelFile();
  
  // 엑셀 저장용 필드명 매핑
  const excelTask = {
    id: Date.now().toString(),
    날짜: newTask.date,
    할일: newTask.todo,
    완료일: newTask.completedDate || '',
    상태: newTask.status
  };
  
  console.log('추가할 작업:', excelTask);
  tasks.push(excelTask);
  
  if (writeExcelFile(tasks)) {
    console.log('엑셀 파일 저장 성공');
    // 클라이언트에는 원래 형태로 반환
    const clientTask = {
      id: excelTask.id,
      date: excelTask.날짜,
      todo: excelTask.할일,
      completedDate: excelTask.완료일,
      status: excelTask.상태
    };
    res.json({ success: true, task: clientTask });
  } else {
    console.log('엑셀 파일 저장 실패');
    res.status(500).json({ success: false, error: '파일 저장 실패' });
  }
});

app.put('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  const updatedTask = req.body;
  let tasks = readExcelFile();
  
  const index = tasks.findIndex(task => task.id === id);
  if (index !== -1) {
    tasks[index] = { ...tasks[index], ...updatedTask };
    if (writeExcelFile(tasks)) {
      res.json({ success: true, task: tasks[index] });
    } else {
      res.status(500).json({ success: false, error: '파일 저장 실패' });
    }
  } else {
    res.status(404).json({ success: false, error: '일정을 찾을 수 없습니다' });
  }
});

app.delete('/api/tasks/:id', (req, res) => {
  const { id } = req.params;
  let tasks = readExcelFile();
  
  const filteredTasks = tasks.filter(task => task.id !== id);
  
  if (tasks.length !== filteredTasks.length) {
    if (writeExcelFile(filteredTasks)) {
      res.json({ success: true });
    } else {
      res.status(500).json({ success: false, error: '파일 저장 실패' });
    }
  } else {
    res.status(404).json({ success: false, error: '일정을 찾을 수 없습니다' });
  }
});

app.post('/api/tasks/bulk', (req, res) => {
  const tasks = req.body;
  if (writeExcelFile(tasks)) {
    res.json({ success: true });
  } else {
    res.status(500).json({ success: false, error: '파일 저장 실패' });
  }
});

initializeExcelFile();

app.listen(PORT, () => {
  console.log(`서버가 http://localhost:${PORT} 에서 실행 중입니다.`);
  console.log(`엑셀 파일 위치: ${path.resolve(EXCEL_FILE)}`);
});