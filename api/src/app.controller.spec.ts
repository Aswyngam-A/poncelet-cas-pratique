import { AppController } from './app.controller.js';

describe('AppController', () => {
  it('répond que le service est en bonne santé', () => {
    const controller = new AppController();
    expect(controller.getHealth()).toEqual({ status: 'ok' });
  });
});
