<template>
  <div id="app">
    <!-- 사이드바 -->
    <nav class="sidebar" :class="{ 'sidebar-collapsed': sidebarCollapsed }">
      <div class="sidebar-header">
        <h2 v-if="!sidebarCollapsed">📅 일정 관리</h2>
        <h2 v-else>📅</h2>
        <button @click="toggleSidebar" class="sidebar-toggle">
          {{ sidebarCollapsed ? '→' : '←' }}
        </button>
      </div>
      
      <ul class="sidebar-menu">
        <li class="menu-item" :class="{ active: activeMenu === 'dashboard' }" @click="setActiveMenu('dashboard')">
          <span class="menu-icon">📊</span>
          <span v-if="!sidebarCollapsed" class="menu-text">대시보드</span>
        </li>
        <li class="menu-item" :class="{ active: activeMenu === 'tasks' }" @click="setActiveMenu('tasks')">
          <span class="menu-icon">📝</span>
          <span v-if="!sidebarCollapsed" class="menu-text">일정 관리</span>
        </li>
        <li class="menu-item" :class="{ active: activeMenu === 'calendar' }" @click="setActiveMenu('calendar')">
          <span class="menu-icon">📅</span>
          <span v-if="!sidebarCollapsed" class="menu-text">달력 보기</span>
        </li>
        <li class="menu-item" :class="{ active: activeMenu === 'reports' }" @click="setActiveMenu('reports')">
          <span class="menu-icon">📈</span>
          <span v-if="!sidebarCollapsed" class="menu-text">리포트</span>
        </li>
        <li class="menu-item" :class="{ active: activeMenu === 'settings' }" @click="setActiveMenu('settings')">
          <span class="menu-icon">⚙️</span>
          <span v-if="!sidebarCollapsed" class="menu-text">설정</span>
        </li>
      </ul>
    </nav>

    <!-- 메인 콘텐츠 -->
    <div class="main-content" :class="{ 'main-expanded': sidebarCollapsed }">
      <!-- 대시보드 -->
      <div v-if="activeMenu === 'dashboard'" class="page">
        <div class="page-header">
          <h1>📊 대시보드</h1>
          <p>일정 현황을 한눈에 확인하세요</p>
        </div>
        
        <div class="dashboard-stats">
          <div class="stat-card">
            <div class="stat-icon">📝</div>
            <div class="stat-info">
              <h3>{{ tasks.length }}</h3>
              <p>전체 일정</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">⏳</div>
            <div class="stat-info">
              <h3>{{ pendingTasks }}</h3>
              <p>대기중</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">🔄</div>
            <div class="stat-info">
              <h3>{{ inProgressTasks }}</h3>
              <p>진행중</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">✅</div>
            <div class="stat-info">
              <h3>{{ completedTasks }}</h3>
              <p>완료</p>
            </div>
          </div>
        </div>

        <div class="recent-tasks">
          <h3>최근 일정</h3>
          <div class="task-list">
            <div v-for="task in recentTasks" :key="task.id" class="recent-task">
              <span :class="'status status-' + task.status">{{ task.status }}</span>
              <span class="task-title">{{ task.todo }}</span>
              <span class="task-date">{{ formatDate(task.date) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 일정 관리 -->
      <div v-if="activeMenu === 'tasks'" class="page">
        <div class="page-header">
          <h1>📝 일정 관리</h1>
          <div class="button-group">
            <button @click="exportToExcel" class="btn btn-export">
              📥 엑셀로 내보내기
            </button>
            <label for="file-upload" class="btn btn-import">
              📤 엑셀 파일 불러오기
            </label>
            <input
              id="file-upload"
              type="file"
              @change="importFromExcel"
              accept=".xlsx,.xls"
              style="display: none"
            />
            <button @click="refreshTasks" class="btn btn-refresh">
              🔄 새로고침
            </button>
          </div>
        </div>

        <div class="add-task-form">
          <input
            v-model="newTask.date"
            type="date"
            placeholder="날짜"
            class="input-field"
          />
          <input
            v-model="newTask.todo"
            type="text"
            placeholder="할 일을 입력하세요"
            class="input-field"
            @keyup.enter="addTask"
          />
          <select v-model="newTask.status" class="input-field">
            <option value="대기중">대기중</option>
            <option value="진행중">진행중</option>
            <option value="완료">완료</option>
          </select>
          <button @click="addTask" class="btn btn-add" :disabled="loading">
            {{ loading ? '저장 중...' : '추가' }}
          </button>
        </div>

        <div class="filter-group">
          <label>상태별 필터:</label>
          <select v-model="filterStatus" class="filter-select">
            <option value="all">전체</option>
            <option value="대기중">대기중</option>
            <option value="진행중">진행중</option>
            <option value="완료">완료</option>
          </select>
          <span class="task-count">총 {{ filteredTasks.length }}개</span>
        </div>

        <div v-if="loading && !tasks.length" class="loading">
          데이터를 불러오는 중...
        </div>

        <table v-else-if="filteredTasks.length > 0" class="task-table">
          <thead>
            <tr>
              <th>날짜</th>
              <th>할 일</th>
              <th>완료일</th>
              <th>상태</th>
              <th>작업</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(task, index) in filteredTasks" :key="task.id">
              <td>
                <input
                  v-if="editingIndex === index"
                  v-model="editingTask.date"
                  type="date"
                  class="edit-input"
                />
                <span v-else>{{ formatDate(task.date) }}</span>
              </td>
              <td>
                <input
                  v-if="editingIndex === index"
                  v-model="editingTask.todo"
                  type="text"
                  class="edit-input"
                />
                <span v-else>{{ task.todo }}</span>
              </td>
              <td>
                <input
                  v-if="editingIndex === index"
                  v-model="editingTask.completedDate"
                  type="date"
                  class="edit-input"
                />
                <span v-else>{{ formatDate(task.completedDate) }}</span>
              </td>
              <td>
                <select
                  v-if="editingIndex === index"
                  v-model="editingTask.status"
                  class="edit-input"
                >
                  <option value="대기중">대기중</option>
                  <option value="진행중">진행중</option>
                  <option value="완료">완료</option>
                </select>
                <span v-else :class="'status status-' + task.status">
                  {{ task.status }}
                </span>
              </td>
              <td>
                <div class="action-buttons">
                  <template v-if="editingIndex === index">
                    <button @click="saveEdit(index)" class="btn-action btn-save" :disabled="saving">
                      ✅
                    </button>
                    <button @click="cancelEdit" class="btn-action btn-cancel">
                      ❌
                    </button>
                  </template>
                  <template v-else>
                    <button @click="editTask(index)" class="btn-action btn-edit">
                      ✏️
                    </button>
                    <button @click="completeTask(index)" class="btn-action btn-complete" v-if="task.status !== '완료'" :disabled="saving">
                      ✔️
                    </button>
                    <button @click="deleteTask(index)" class="btn-action btn-delete" :disabled="saving">
                      🗑️
                    </button>
                  </template>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        <div v-else class="no-tasks">
          일정이 없습니다. 새로운 일정을 추가해주세요.
        </div>

        <div v-if="error" class="error-message">
          {{ error }}
        </div>
      </div>

      <!-- 달력 보기 -->
      <div v-if="activeMenu === 'calendar'" class="page">
        <div class="page-header">
          <h1>📅 달력 보기</h1>
          <p>달력 형태로 일정을 확인하세요</p>
        </div>
        
        <div class="calendar-container">
          <!-- 달력 헤더 -->
          <div class="calendar-header">
            <button @click="previousMonth" class="calendar-nav-btn">
              ‹
            </button>
            <h2 class="calendar-title">
              {{ currentYear }}년 {{ currentMonth }}월
            </h2>
            <button @click="nextMonth" class="calendar-nav-btn">
              ›
            </button>
          </div>
          
          <div class="calendar-controls">
            <button @click="goToToday" class="btn btn-today">오늘</button>
            <button @click="showAddTaskModal = true" class="btn btn-add">
              ➕ 일정 추가
            </button>
          </div>

          <!-- 달력 그리드 -->
          <div class="calendar-grid">
            <!-- 요일 헤더 -->
            <div class="calendar-weekdays">
              <div v-for="day in weekdays" :key="day" class="weekday">
                {{ day }}
              </div>
            </div>
            
            <!-- 날짜 셀들 -->
            <div class="calendar-days">
              <div
                v-for="date in calendarDates"
                :key="`${date.year}-${date.month}-${date.day}`"
                :class="[
                  'calendar-day',
                  {
                    'other-month': !date.isCurrentMonth,
                    'today': date.isToday,
                    'has-tasks': getTasksForDate(date).length > 0,
                    'selected': selectedDate && isSameDate(selectedDate, date)
                  }
                ]"
                @click="selectDate(date)"
              >
                <div class="day-number">{{ date.day }}</div>
                <div class="day-tasks">
                  <div
                    v-for="task in getTasksForDate(date).slice(0, 3)"
                    :key="task.id"
                    :class="[
                      'task-dot',
                      'task-dot-' + task.status
                    ]"
                    :title="task.todo"
                  >
                    {{ task.todo.length > 10 ? task.todo.substring(0, 10) + '...' : task.todo }}
                  </div>
                  <div
                    v-if="getTasksForDate(date).length > 3"
                    class="more-tasks"
                  >
                    +{{ getTasksForDate(date).length - 3 }}개 더
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 선택된 날짜의 일정 목록 -->
        <div v-if="selectedDate" class="selected-date-tasks">
          <h3>{{ formatDateKorean(selectedDate) }} 일정</h3>
          <div class="selected-tasks-list">
            <div
              v-for="task in getTasksForDate(selectedDate)"
              :key="task.id"
              class="selected-task-item"
            >
              <span :class="'status status-' + task.status">{{ task.status }}</span>
              <span class="task-content">{{ task.todo }}</span>
              <div class="task-actions">
                <button @click="editTaskFromCalendar(task)" class="btn-action btn-edit">✏️</button>
                <button @click="completeTaskFromCalendar(task)" class="btn-action btn-complete" v-if="task.status !== '완료'">✔️</button>
                <button @click="deleteTaskFromCalendar(task)" class="btn-action btn-delete">🗑️</button>
              </div>
            </div>
            <div v-if="getTasksForDate(selectedDate).length === 0" class="no-tasks-selected">
              이 날에는 일정이 없습니다.
              <button @click="addTaskForDate(selectedDate)" class="btn btn-add-small">
                일정 추가
              </button>
            </div>
          </div>
        </div>

        <!-- 일정 추가 모달 -->
        <div v-if="showAddTaskModal" class="modal-overlay" @click="closeAddTaskModal">
          <div class="modal-content" @click.stop>
            <div class="modal-header">
              <h3>새 일정 추가</h3>
              <button @click="closeAddTaskModal" class="modal-close">×</button>
            </div>
            <div class="modal-body">
              <div class="form-group">
                <label>날짜</label>
                <input
                  v-model="modalTask.date"
                  type="date"
                  class="input-field"
                />
              </div>
              <div class="form-group">
                <label>할 일</label>
                <input
                  v-model="modalTask.todo"
                  type="text"
                  placeholder="할 일을 입력하세요"
                  class="input-field"
                  @keyup.enter="addTaskFromModal"
                />
              </div>
              <div class="form-group">
                <label>상태</label>
                <select v-model="modalTask.status" class="input-field">
                  <option value="대기중">대기중</option>
                  <option value="진행중">진행중</option>
                  <option value="완료">완료</option>
                </select>
              </div>
            </div>
            <div class="modal-footer">
              <button @click="closeAddTaskModal" class="btn btn-cancel">취소</button>
              <button @click="addTaskFromModal" class="btn btn-add" :disabled="!modalTask.todo || !modalTask.date">
                추가
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 리포트 -->
      <div v-if="activeMenu === 'reports'" class="page">
        <div class="page-header">
          <h1>📈 리포트</h1>
          <p>일정 완료율과 통계를 확인하세요</p>
        </div>
        
        <div class="report-charts">
          <div class="chart-card">
            <h3>완료율</h3>
            <div class="progress-circle">
              <div class="progress-text">{{ completionRate }}%</div>
            </div>
          </div>
          
          <div class="chart-card">
            <h3>월별 통계</h3>
            <div class="coming-soon-small">
              차트 준비 중...
            </div>
          </div>
        </div>
      </div>

      <!-- 설정 -->
      <div v-if="activeMenu === 'settings'" class="page">
        <div class="page-header">
          <h1>⚙️ 설정</h1>
          <p>앱 설정을 관리하세요</p>
        </div>
        
        <div class="settings-section">
          <h3>일반 설정</h3>
          <div class="setting-item">
            <label>자동 새로고침</label>
            <input type="checkbox" v-model="autoRefresh" />
          </div>
          <div class="setting-item">
            <label>알림 설정</label>
            <input type="checkbox" v-model="notifications" />
          </div>
        </div>
        
        <div class="settings-section">
          <h3>데이터 관리</h3>
          <div class="setting-item">
            <button @click="clearAllData" class="btn btn-danger">
              🗑️ 모든 데이터 삭제
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'
import * as XLSX from 'xlsx'
import dayjs from 'dayjs'
import 'dayjs/locale/ko'

dayjs.locale('ko')

const API_URL = 'http://localhost:3001/api'

export default {
  name: 'App',
  setup() {
    const tasks = ref([])
    const newTask = ref({
      date: '',
      todo: '',
      completedDate: '',
      status: '대기중'
    })
    const editingIndex = ref(-1)
    const editingTask = ref({})
    const filterStatus = ref('all')
    const loading = ref(false)
    const saving = ref(false)
    const error = ref('')
    
    // 사이드바 관련
    const sidebarCollapsed = ref(false)
    const activeMenu = ref('dashboard')
    
    // 설정
    const autoRefresh = ref(true)
    const notifications = ref(true)
    
    // 달력 관련
    const currentDate = ref(dayjs())
    const selectedDate = ref(null)
    const showAddTaskModal = ref(false)
    const modalTask = ref({
      date: '',
      todo: '',
      status: '대기중'
    })
    const weekdays = ['일', '월', '화', '수', '목', '금', '토']

    const filteredTasks = computed(() => {
      if (filterStatus.value === 'all') {
        return tasks.value
      }
      return tasks.value.filter(task => task.status === filterStatus.value)
    })

    // 대시보드 통계
    const pendingTasks = computed(() => 
      tasks.value.filter(task => task.status === '대기중').length
    )
    
    const inProgressTasks = computed(() => 
      tasks.value.filter(task => task.status === '진행중').length
    )
    
    const completedTasks = computed(() => 
      tasks.value.filter(task => task.status === '완료').length
    )
    
    const completionRate = computed(() => {
      if (tasks.value.length === 0) return 0
      return Math.round((completedTasks.value / tasks.value.length) * 100)
    })
    
    const recentTasks = computed(() => 
      tasks.value.slice(0, 5)
    )
    
    // 달력 관련 computed
    const currentYear = computed(() => currentDate.value.year())
    const currentMonth = computed(() => currentDate.value.month() + 1)
    
    const calendarDates = computed(() => {
      const startOfMonth = currentDate.value.startOf('month')
      const endOfMonth = currentDate.value.endOf('month')
      const startOfCalendar = startOfMonth.startOf('week')
      const endOfCalendar = endOfMonth.endOf('week')
      
      const dates = []
      let currentCalendarDate = startOfCalendar
      
      while (currentCalendarDate.isBefore(endOfCalendar) || currentCalendarDate.isSame(endOfCalendar)) {
        dates.push({
          year: currentCalendarDate.year(),
          month: currentCalendarDate.month() + 1,
          day: currentCalendarDate.date(),
          date: currentCalendarDate.format('YYYY-MM-DD'),
          isCurrentMonth: currentCalendarDate.month() === currentDate.value.month(),
          isToday: currentCalendarDate.isSame(dayjs(), 'day'),
          dayjs: currentCalendarDate
        })
        currentCalendarDate = currentCalendarDate.add(1, 'day')
      }
      
      return dates
    })

    const formatDate = (dateStr) => {
      if (!dateStr) return ''
      return dayjs(dateStr).format('YYYY-MM-DD')
    }
    
    const formatDateKorean = (date) => {
      if (!date) return ''
      const dateObj = date.dayjs || dayjs(date.date)
      return dateObj.format('YYYY년 M월 D일 (ddd)')
    }

    const showError = (message) => {
      error.value = message
      setTimeout(() => {
        error.value = ''
      }, 3000)
    }

    // 사이드바 함수들
    const toggleSidebar = () => {
      sidebarCollapsed.value = !sidebarCollapsed.value
    }

    const setActiveMenu = (menu) => {
      activeMenu.value = menu
    }

    const fetchTasks = async () => {
      try {
        loading.value = true
        const response = await axios.get(`${API_URL}/tasks`)
        tasks.value = response.data
      } catch (err) {
        showError('일정을 불러오는데 실패했습니다. 서버를 확인해주세요.')
        console.error('Error fetching tasks:', err)
      } finally {
        loading.value = false
      }
    }

    const refreshTasks = () => {
      fetchTasks()
    }

    const addTask = async () => {
      if (!newTask.value.todo || !newTask.value.date) {
        alert('날짜와 할 일을 입력해주세요.')
        return
      }

      try {
        loading.value = true
        const taskData = {
          date: newTask.value.date,
          todo: newTask.value.todo,
          completedDate: newTask.value.status === '완료' ? dayjs().format('YYYY-MM-DD') : '',
          status: newTask.value.status
        }

        const response = await axios.post(`${API_URL}/tasks`, taskData)
        
        if (response.data.success) {
          tasks.value.push(response.data.task)
          newTask.value = {
            date: '',
            todo: '',
            completedDate: '',
            status: '대기중'
          }
        }
      } catch (err) {
        showError('일정 추가에 실패했습니다.')
        console.error('Error adding task:', err)
      } finally {
        loading.value = false
      }
    }

    const editTask = (index) => {
      const actualTask = filteredTasks.value[index]
      editingIndex.value = index
      editingTask.value = { ...actualTask }
    }

    const saveEdit = async (index) => {
      try {
        saving.value = true
        const actualTask = filteredTasks.value[index]
        
        const response = await axios.put(`${API_URL}/tasks/${actualTask.id}`, editingTask.value)
        
        if (response.data.success) {
          const taskIndex = tasks.value.findIndex(t => t.id === actualTask.id)
          tasks.value[taskIndex] = response.data.task
          editingIndex.value = -1
          editingTask.value = {}
        }
      } catch (err) {
        showError('수정에 실패했습니다.')
        console.error('Error updating task:', err)
      } finally {
        saving.value = false
      }
    }

    const cancelEdit = () => {
      editingIndex.value = -1
      editingTask.value = {}
    }

    const completeTask = async (index) => {
      try {
        saving.value = true
        const actualTask = filteredTasks.value[index]
        
        const updatedData = {
          status: '완료',
          completedDate: dayjs().format('YYYY-MM-DD')
        }
        
        const response = await axios.put(`${API_URL}/tasks/${actualTask.id}`, updatedData)
        
        if (response.data.success) {
          const taskIndex = tasks.value.findIndex(t => t.id === actualTask.id)
          tasks.value[taskIndex] = { ...tasks.value[taskIndex], ...updatedData }
        }
      } catch (err) {
        showError('상태 변경에 실패했습니다.')
        console.error('Error completing task:', err)
      } finally {
        saving.value = false
      }
    }

    const deleteTask = async (index) => {
      if (!confirm('정말 삭제하시겠습니까?')) return
      
      try {
        saving.value = true
        const actualTask = filteredTasks.value[index]
        
        const response = await axios.delete(`${API_URL}/tasks/${actualTask.id}`)
        
        if (response.data.success) {
          const taskIndex = tasks.value.findIndex(t => t.id === actualTask.id)
          tasks.value.splice(taskIndex, 1)
        }
      } catch (err) {
        showError('삭제에 실패했습니다.')
        console.error('Error deleting task:', err)
      } finally {
        saving.value = false
      }
    }

    const exportToExcel = () => {
      const worksheet_data = tasks.value.map(task => ({
        '날짜': formatDate(task.date),
        '할일': task.todo,
        '완료일': formatDate(task.completedDate),
        '상태': task.status
      }))

      const worksheet = XLSX.utils.json_to_sheet(worksheet_data)
      const workbook = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(workbook, worksheet, '일정')

      const fileName = `일정관리_${dayjs().format('YYYY-MM-DD')}.xlsx`
      XLSX.writeFile(workbook, fileName)
    }

    const importFromExcel = async (event) => {
      const file = event.target.files[0]
      if (!file) return

      const reader = new FileReader()
      reader.onload = async (e) => {
        try {
          const data = new Uint8Array(e.target.result)
          const workbook = XLSX.read(data, { type: 'array' })
          const worksheet = workbook.Sheets[workbook.SheetNames[0]]
          const jsonData = XLSX.utils.sheet_to_json(worksheet)

          const importedTasks = jsonData.map(row => ({
            date: row['날짜'] || '',
            todo: row['할일'] || '',
            completedDate: row['완료일'] || '',
            status: row['상태'] || '대기중'
          }))

          loading.value = true
          const response = await axios.post(`${API_URL}/tasks/bulk`, importedTasks)
          
          if (response.data.success) {
            await fetchTasks()
            alert('엑셀 파일을 성공적으로 불러왔습니다.')
          }
        } catch (err) {
          showError('엑셀 파일 불러오기에 실패했습니다.')
          console.error('Error importing Excel:', err)
        } finally {
          loading.value = false
          event.target.value = ''
        }
      }
      reader.readAsArrayBuffer(file)
    }

    const clearAllData = async () => {
      if (!confirm('정말 모든 데이터를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.')) return
      
      try {
        const response = await axios.post(`${API_URL}/tasks/bulk`, [])
        if (response.data.success) {
          tasks.value = []
          alert('모든 데이터가 삭제되었습니다.')
        }
      } catch (err) {
        showError('데이터 삭제에 실패했습니다.')
        console.error('Error clearing data:', err)
      }
    }

    // 달력 관련 함수들
    const getTasksForDate = (date) => {
      const dateStr = date.date || dayjs(date).format('YYYY-MM-DD')
      return tasks.value.filter(task => task.date === dateStr)
    }

    const isSameDate = (date1, date2) => {
      const d1 = date1.date || dayjs(date1).format('YYYY-MM-DD')
      const d2 = date2.date || dayjs(date2).format('YYYY-MM-DD')
      return d1 === d2
    }

    const selectDate = (date) => {
      selectedDate.value = date
    }

    const previousMonth = () => {
      currentDate.value = currentDate.value.subtract(1, 'month')
      selectedDate.value = null
    }

    const nextMonth = () => {
      currentDate.value = currentDate.value.add(1, 'month')
      selectedDate.value = null
    }

    const goToToday = () => {
      currentDate.value = dayjs()
      selectedDate.value = {
        year: dayjs().year(),
        month: dayjs().month() + 1,
        day: dayjs().date(),
        date: dayjs().format('YYYY-MM-DD'),
        isCurrentMonth: true,
        isToday: true,
        dayjs: dayjs()
      }
    }

    const addTaskForDate = (date) => {
      modalTask.value = {
        date: date.date,
        todo: '',
        status: '대기중'
      }
      showAddTaskModal.value = true
    }

    const closeAddTaskModal = () => {
      showAddTaskModal.value = false
      modalTask.value = {
        date: '',
        todo: '',
        status: '대기중'
      }
    }

    const addTaskFromModal = async () => {
      if (!modalTask.value.todo || !modalTask.value.date) {
        alert('날짜와 할 일을 입력해주세요.')
        return
      }

      try {
        loading.value = true
        const taskData = {
          date: modalTask.value.date,
          todo: modalTask.value.todo,
          completedDate: modalTask.value.status === '완료' ? dayjs().format('YYYY-MM-DD') : '',
          status: modalTask.value.status
        }

        const response = await axios.post(`${API_URL}/tasks`, taskData)
        
        if (response.data.success) {
          tasks.value.push(response.data.task)
          closeAddTaskModal()
        }
      } catch (err) {
        showError('일정 추가에 실패했습니다.')
        console.error('Error adding task:', err)
      } finally {
        loading.value = false
      }
    }

    const editTaskFromCalendar = async (task) => {
      // 일정 관리 탭으로 이동하여 수정
      activeMenu.value = 'tasks'
      // 약간의 딜레이 후 해당 태스크를 편집 모드로 설정
      setTimeout(() => {
        const taskIndex = filteredTasks.value.findIndex(t => t.id === task.id)
        if (taskIndex !== -1) {
          editTask(taskIndex)
        }
      }, 100)
    }

    const completeTaskFromCalendar = async (task) => {
      try {
        saving.value = true
        
        const updatedData = {
          status: '완료',
          completedDate: dayjs().format('YYYY-MM-DD')
        }
        
        const response = await axios.put(`${API_URL}/tasks/${task.id}`, updatedData)
        
        if (response.data.success) {
          const taskIndex = tasks.value.findIndex(t => t.id === task.id)
          tasks.value[taskIndex] = { ...tasks.value[taskIndex], ...updatedData }
        }
      } catch (err) {
        showError('상태 변경에 실패했습니다.')
        console.error('Error completing task:', err)
      } finally {
        saving.value = false
      }
    }

    const deleteTaskFromCalendar = async (task) => {
      if (!confirm('정말 삭제하시겠습니까?')) return
      
      try {
        saving.value = true
        
        const response = await axios.delete(`${API_URL}/tasks/${task.id}`)
        
        if (response.data.success) {
          const taskIndex = tasks.value.findIndex(t => t.id === task.id)
          tasks.value.splice(taskIndex, 1)
        }
      } catch (err) {
        showError('삭제에 실패했습니다.')
        console.error('Error deleting task:', err)
      } finally {
        saving.value = false
      }
    }

    onMounted(() => {
      fetchTasks()
    })

    return {
      tasks,
      newTask,
      editingIndex,
      editingTask,
      filterStatus,
      filteredTasks,
      loading,
      saving,
      error,
      sidebarCollapsed,
      activeMenu,
      autoRefresh,
      notifications,
      pendingTasks,
      inProgressTasks,
      completedTasks,
      completionRate,
      recentTasks,
      // 달력 관련
      currentDate,
      selectedDate,
      showAddTaskModal,
      modalTask,
      weekdays,
      currentYear,
      currentMonth,
      calendarDates,
      formatDate,
      formatDateKorean,
      getTasksForDate,
      isSameDate,
      selectDate,
      previousMonth,
      nextMonth,
      goToToday,
      addTaskForDate,
      closeAddTaskModal,
      addTaskFromModal,
      editTaskFromCalendar,
      completeTaskFromCalendar,
      deleteTaskFromCalendar,
      toggleSidebar,
      setActiveMenu,
      addTask,
      editTask,
      saveEdit,
      cancelEdit,
      completeTask,
      deleteTask,
      exportToExcel,
      importFromExcel,
      refreshTasks,
      clearAllData
    }
  }
}
</script>