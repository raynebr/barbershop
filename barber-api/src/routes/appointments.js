import { Router } from 'express';
import { AppointmentController } from '../controllers/AppointmentController.js';
import { ensureAuthenticated } from '../middlewares/ensureAuthenticated.js';

const appointmentsRoutes = Router();
const appointmentController = new AppointmentController();

appointmentsRoutes.post('/create', ensureAuthenticated, appointmentController.create.bind(appointmentController));
appointmentsRoutes.get('/available', ensureAuthenticated, appointmentController.listAvailableTimes.bind(appointmentController));
appointmentsRoutes.get('/client', ensureAuthenticated, appointmentController.listClientAppointments.bind(appointmentController));
appointmentsRoutes.get('/barber', ensureAuthenticated, appointmentController.listBarberAppointments.bind(appointmentController));
appointmentsRoutes.patch('/:id/cancel', ensureAuthenticated, appointmentController.cancelAppointment.bind(appointmentController));
appointmentsRoutes.patch('/:id/complete', ensureAuthenticated, appointmentController.completeAppointment.bind(appointmentController));
appointmentsRoutes.patch('/:id/confirm', ensureAuthenticated, appointmentController.confirmAppointment.bind(appointmentController));

export { appointmentsRoutes };
