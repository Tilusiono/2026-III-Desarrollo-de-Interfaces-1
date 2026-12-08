export class WebController {
  dashboard = (req, res) => res.render('pages/dashboard/index', { title: 'Panel principal', active: 'dashboard' });
}
