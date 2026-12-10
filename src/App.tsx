/* Main App Component - Handles routing (using react-router-dom) and providers */
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ThemeProvider } from 'next-themes'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from '@/contexts/AuthContext'
import Layout from '@/components/Layout'

// Páginas
import Index from '@/pages/Index'
import CoursesPage from '@/pages/Courses'
import CourseDetailPage from '@/pages/CourseDetail'
import LessonViewPage from '@/pages/LessonView'
import TracksPage from '@/pages/Tracks'
import TrackDetailPage from '@/pages/TrackDetail'
import StudentDashboardPage from '@/pages/StudentDashboard'
import EmployeeAreaPage from '@/pages/EmployeeArea'
import AdminDashboardPage from '@/pages/AdminDashboard'
import ResetPasswordPage from '@/pages/ResetPassword'
import CertificatesPage from '@/pages/Certificates'
import CertificateViewPage from '@/pages/CertificateView'
import NotFound from '@/pages/NotFound'

const App = () => (
  <ThemeProvider attribute="class" forcedTheme="light" disableTransitionOnChange>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner richColors position="top-right" />
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Index />} />
              <Route path="/cursos" element={<CoursesPage />} />
              <Route path="/cursos/:slug" element={<CourseDetailPage />} />
              <Route path="/aulas/:id" element={<LessonViewPage />} />
              <Route path="/trilhas" element={<TracksPage />} />
              <Route path="/trilhas/:slug" element={<TrackDetailPage />} />
              <Route path="/aluno" element={<StudentDashboardPage />} />
              <Route path="/funcionario" element={<EmployeeAreaPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
              <Route path="/certificados" element={<CertificatesPage />} />
            </Route>
            <Route path="/certificados/:code" element={<CertificateViewPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </ThemeProvider>
)

export default App
