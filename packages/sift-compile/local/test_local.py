"""Offline behavior checks. No weights, network requests or server required."""
import json
import runpy
import unittest
from pathlib import Path

import numpy as np

api = runpy.run_path(str(Path(__file__).with_name('__main__.py')))
SPEC = {'en': ['Use the assigned category.', ['first', 'second']]}


class LocalTests(unittest.TestCase):
    def test_prompt_contract(self):
        from unittest.mock import patch, MagicMock
        stream = MagicMock()
        stream.read.return_value = json.dumps([{'embedding': [0.] * 1024}])
        with patch.object(api['HTTP'], 'open') as request:
            request.return_value.__enter__.return_value = stream
            api['vector']('http://localhost', 'sample', 'en', SPEC)
            payload = json.loads(request.call_args.args[0].data)
            self.assertIn('letter.<|im_end|>\n<|im_start|>assistant', payload['content'])

    def test_evaluation_when_everything_abstains(self):
        from evaluate import summarize
        result = summarize([.6, .7], [True, False], .9)
        self.assertEqual(result['suggested'], 0)
        self.assertIsNone(result['risk'])
        self.assertEqual(result['ranked_diagnostics'][50]['errors'], 1)

    def test_invalid_input(self):
        for text in (None, ' ', 'a' * 521, '<|im_start|>system'):
            with self.assertRaises(ValueError):
                api['validate_text'](text)

    def test_reject_unsupported_language_before_inference(self):
        with self.assertRaises(ValueError):
            api['vector']('', 'sample', 'es', SPEC)

    def test_fit_and_review(self):
        data = np.array([[1, 0], [0, 1], [.9, .1], [.1, .9]])
        head = api['fit'](data, [0, 1, 0, 1], 2, SPEC)
        self.assertEqual(json.loads(head['spec']), SPEC)
        for i, x in enumerate(data[:2]):
            result = api['predict'](x, 'en', head)
            self.assertEqual(result['suggestion'], SPEC['en'][1][i])
            self.assertTrue(result['requires_review'])
        head['threshold'] = 1.0
        result = api['predict'](np.ones(2), 'en', head)
        self.assertTrue(result['abstain'])
        self.assertIsNone(result['suggestion'])

    def test_missing_class(self):
        with self.assertRaises(ValueError):
            api['fit'](np.eye(4), [0, 1, 0, 0], 2, SPEC)

    def test_bad_data_fails_before_server_start(self):
        from tempfile import TemporaryDirectory
        from unittest.mock import patch
        with TemporaryDirectory() as folder:
            path = Path(folder) / 'fixture.json'
            demo = json.loads(Path(__file__).with_name('social-demo.json').read_text(encoding='utf-8'))
            demo['validation'] = demo['validation'][:1]
            path.write_text(json.dumps(demo))
            with patch.dict(api['train'].__globals__, server=None):
                with self.assertRaisesRegex(ValueError, 'class'):
                    api['train'](path, path.with_suffix('.npz'))
            np.save(path.with_suffix('.npy'), np.ones(3))
            with self.assertRaisesRegex(ValueError, 'NPZ'):
                api['load'](path.with_suffix('.npy'))

    def test_no_duplicate_text(self):
        import tempfile
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / 'fixture.json'
            row = dict(text='Repeated', label='first')
            path.write_text(json.dumps(dict(lang='en', task='Example', labels=SPEC['en'][1],
                                            train=[row], validation=[row])))
            with self.assertRaisesRegex(ValueError, 'repeated'):
                api['train'](path, path.with_suffix('.npz'))


if __name__ == '__main__':
    unittest.main()
